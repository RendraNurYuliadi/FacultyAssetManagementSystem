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

async function GETHandler() {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const db = await getDb();
        const [programs, faculties] = await Promise.all([
            db.collection<StudyProgramDocument>('study_programs')
                .find({})
                .sort({ name: 1 })
                .toArray(),
            db.collection<FacultyDocument>('faculties')
                .find({})
                .sort({ name: 1 })
                .toArray(),
        ]);
        const facultyById = new Map(
            faculties.map((faculty) => [faculty._id.toString(), faculty.name]),
        );
        return NextResponse.json({
            studyPrograms: programs.map((program) => ({
                ...displayStudyProgram(program),
                facultyName: facultyById.get(program.facultyId) ?? 'Fakultas tidak ditemukan',
            })),
            faculties: faculties.map((faculty) => ({
                id: faculty._id.toString(),
                name: faculty.name,
                status: faculty.status,
            })),
        });
    } catch (error) {
        return reportManagementError('study program listing', error);
    }
}

async function POSTHandler(request: Request) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const program = readProgram(await request.formData());
        const validationError = validateProgram(program);
        if (validationError) return errorResponse(validationError);

        const db = await getDb();
        const faculty = await db
            .collection<FacultyDocument>('faculties')
            .findOne({ _id: new ObjectId(program.facultyId) });
        if (!faculty) return errorResponse('Fakultas tidak ditemukan.', 404);
        if (program.status === 'Aktif' && faculty.status !== 'Aktif') {
            return errorResponse(
                'Program studi aktif hanya dapat ditambahkan ke fakultas yang aktif.',
            );
        }
        const duplicate = await db.collection<StudyProgramDocument>('study_programs')
            .findOne({
                facultyId: program.facultyId,
                $or: [
                    { name: { $regex: `^${escapeRegex(program.name)}$`, $options: 'i' } },
                    ...(program.code ? [{ code: program.code }] : []),
                ],
            });
        if (duplicate) return errorResponse('Nama atau kode program studi sudah digunakan pada fakultas tersebut.', 409);

        const now = new Date();
        const programs = db.collection<StudyProgramDocument>('study_programs');
        const result = await programs.insertOne({
            _id: new ObjectId(),
            ...program,
            code: program.code || `PRO-${new ObjectId().toHexString().slice(-8).toUpperCase()}`,
            status: program.status as StudyProgramDocument['status'],
            createdAt: now,
            updatedAt: now,
        });
        const created = await programs.findOne({ _id: result.insertedId });
        return NextResponse.json(
            {
                studyProgram: created
                    ? {
                          ...displayStudyProgram(created),
                          facultyName: faculty.name,
                      }
                    : null,
            },
            { status: 201 },
        );
    } catch (error) {
        return reportManagementError('study program creation', error);
    }
}

export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
