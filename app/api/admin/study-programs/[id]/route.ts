import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import {
    displayStudyProgram,
    type FacultyDocument,
    type StudyProgramDocument,
} from '@/lib/server/academic-catalog';
import { reportManagementError, requireAdmin } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

function readProgram(form: FormData) {
    const name = form.get('name');
    const code = form.get('code');
    const facultyId = form.get('facultyId');
    const status = form.get('status');
    return {
        name: typeof name === 'string' ? name.trim() : '',
        code: typeof code === 'string' ? code.trim().toUpperCase() : '',
        facultyId: typeof facultyId === 'string' ? facultyId : '',
        status: typeof status === 'string' ? status : '',
    };
}

function validateProgram(program: ReturnType<typeof readProgram>) {
    if (!program.name || program.name.length > 255) {
        return 'Nama program studi wajib diisi (maksimal 255 karakter).';
    }
    if (program.code.length > 40) return 'Kode program studi maksimal 40 karakter.';
    if (!ObjectId.isValid(program.facultyId)) return 'Pilih fakultas yang valid.';
    if (!['Aktif', 'Tidak Aktif'].includes(program.status)) {
        return 'Status program studi tidak valid.';
    }
    return null;
}

function escapeRegex(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function PATCHHandler(request: Request, { params }: RouteContext) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await params;
        if (!ObjectId.isValid(id)) return errorResponse('ID program studi tidak valid.', 400);

        const program = readProgram(await request.formData());
        const validationError = validateProgram(program);
        if (validationError) return errorResponse(validationError);
        const db = await getDb();
        const programs = db.collection<StudyProgramDocument>('study_programs');
        const programId = new ObjectId(id);
        const existing = await programs.findOne({ _id: programId });
        if (!existing) return errorResponse('Program studi tidak ditemukan.', 404);
        const faculty = await db.collection<FacultyDocument>('faculties')
            .findOne({ _id: new ObjectId(program.facultyId) });
        if (!faculty) return errorResponse('Fakultas tidak ditemukan.', 404);
        if (program.status === 'Aktif' && faculty.status !== 'Aktif') {
            return errorResponse(
                'Program studi aktif hanya dapat dikaitkan dengan fakultas yang aktif.',
            );
        }
        const duplicate = await programs.findOne({
            _id: { $ne: programId },
            facultyId: program.facultyId,
            $or: [
                { name: { $regex: `^${escapeRegex(program.name)}$`, $options: 'i' } },
                ...(program.code ? [{ code: program.code }] : []),
            ],
        });
        if (duplicate) return errorResponse('Nama atau kode program studi sudah digunakan pada fakultas tersebut.', 409);

        await programs.updateOne(
            { _id: programId },
            {
                $set: {
                    ...program,
                    code: program.code || existing.code,
                    status: program.status as StudyProgramDocument['status'],
                    updatedAt: new Date(),
                },
            },
        );
        if (
            existing.name !== program.name ||
            existing.facultyId !== program.facultyId
        ) {
            const existingFaculty = await db
                .collection<FacultyDocument>('faculties')
                .findOne({ _id: new ObjectId(existing.facultyId) });
            if (existingFaculty) {
                await db.collection('users').updateMany(
                    {
                        faculty: existingFaculty.name,
                        study_program: existing.name,
                    },
                    {
                        $set: {
                            faculty: faculty.name,
                            study_program: program.name,
                        },
                    },
                );
            }
        }
        const saved = await programs.findOne({ _id: programId });
        return NextResponse.json({
            studyProgram: saved
                ? { ...displayStudyProgram(saved), facultyName: faculty.name }
                : null,
        });
    } catch (error) {
        return reportManagementError('study program update', error);
    }
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await params;
        if (!ObjectId.isValid(id)) return errorResponse('ID program studi tidak valid.', 400);

        const db = await getDb();
        const programs = db.collection<StudyProgramDocument>('study_programs');
        const programId = new ObjectId(id);
        const existing = await programs.findOne({ _id: programId });
        if (!existing) return errorResponse('Program studi tidak ditemukan.', 404);
        const faculty = await db.collection<FacultyDocument>('faculties')
            .findOne({ _id: new ObjectId(existing.facultyId) });
        if (faculty) {
            const linkedUser = await db.collection('users').findOne(
                {
                    faculty: faculty.name,
                    study_program: existing.name,
                },
                { projection: { _id: 1 } },
            );
            if (linkedUser) {
                return errorResponse(
                    'Program studi masih digunakan oleh akun pengguna. Ubah status menjadi Tidak Aktif.',
                    409,
                );
            }
        }
        await programs.deleteOne({ _id: programId });
        return NextResponse.json({ deleted: true });
    } catch (error) {
        return reportManagementError('study program deletion', error);
    }
}

export const PATCH = withActivity(PATCHHandler);
export const DELETE = withActivity(DELETEHandler);
