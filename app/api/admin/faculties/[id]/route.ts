import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import {
    displayFaculty,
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

function readFaculty(form: FormData) {
    const name = form.get('name');
    const code = form.get('code');
    const description = form.get('description');
    const sortOrder = form.get('sortOrder');
    const status = form.get('status');
    return {
        name: typeof name === 'string' ? name.trim() : '',
        code: typeof code === 'string' ? code.trim().toUpperCase() : '',
        description:
            typeof description === 'string' ? description.trim() : '',
        sortOrder:
            typeof sortOrder === 'string' && sortOrder.trim()
                ? Number(sortOrder)
                : 0,
        status: typeof status === 'string' ? status : '',
    };
}

function validateFaculty(faculty: ReturnType<typeof readFaculty>) {
    if (!faculty.name || faculty.name.length > 255) {
        return 'Nama fakultas wajib diisi (maksimal 255 karakter).';
    }
    if (faculty.code.length > 40) return 'Kode fakultas maksimal 40 karakter.';
    if (!faculty.description || faculty.description.length > 500) {
        return 'Deskripsi fakultas wajib diisi (maksimal 500 karakter).';
    }
    if (
        !Number.isSafeInteger(faculty.sortOrder) ||
        faculty.sortOrder < 1 ||
        faculty.sortOrder > 9999
    ) {
        return 'Urutan fakultas harus berupa angka dari 1 sampai 9.999.';
    }
    if (!['Aktif', 'Tidak Aktif'].includes(faculty.status)) {
        return 'Status fakultas tidak valid.';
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
        if (!ObjectId.isValid(id)) return errorResponse('ID fakultas tidak valid.', 400);

        const faculty = readFaculty(await request.formData());
        const validationError = validateFaculty(faculty);
        if (validationError) return errorResponse(validationError);

        const db = await getDb();
        const faculties = db.collection<FacultyDocument>('faculties');
        const facultyId = new ObjectId(id);
        const existing = await faculties.findOne({ _id: facultyId });
        if (!existing) return errorResponse('Fakultas tidak ditemukan.', 404);
        const duplicate = await faculties.findOne({
            _id: { $ne: facultyId },
            $or: [
                { name: { $regex: `^${escapeRegex(faculty.name)}$`, $options: 'i' } },
                ...(faculty.code ? [{ code: faculty.code }] : []),
            ],
        });
        if (duplicate) return errorResponse('Nama atau kode fakultas sudah digunakan.', 409);

        await faculties.updateOne(
            { _id: facultyId },
            {
                $set: {
                    ...faculty,
                    code: faculty.code || existing.code,
                    status: faculty.status as FacultyDocument['status'],
                    updatedAt: new Date(),
                },
            },
        );
        if (existing.name !== faculty.name) {
            await db.collection('users').updateMany(
                { faculty: existing.name },
                { $set: { faculty: faculty.name } },
            );
        }
        const saved = await faculties.findOne({ _id: facultyId });
        return NextResponse.json({
            faculty: saved ? displayFaculty(saved) : null,
        });
    } catch (error) {
        return reportManagementError('faculty update', error);
    }
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await params;
        if (!ObjectId.isValid(id)) return errorResponse('ID fakultas tidak valid.', 400);

        const db = await getDb();
        const faculties = db.collection<FacultyDocument>('faculties');
        const facultyId = new ObjectId(id);
        const existing = await faculties.findOne({ _id: facultyId });
        if (!existing) return errorResponse('Fakultas tidak ditemukan.', 404);
        const linkedProgram = await db
            .collection<StudyProgramDocument>('study_programs')
            .findOne({ facultyId: id }, { projection: { _id: 1 } });
        if (linkedProgram) {
            return errorResponse(
                'Fakultas masih memiliki program studi. Hapus program studi terlebih dahulu.',
                409,
            );
        }
        const linkedUser = await db.collection('users').findOne(
            { faculty: existing.name },
            { projection: { _id: 1 } },
        );
        if (linkedUser) {
            return errorResponse(
                'Fakultas masih digunakan oleh akun pengguna. Ubah status menjadi Tidak Aktif.',
                409,
            );
        }
        await faculties.deleteOne({ _id: facultyId });
        return NextResponse.json({ deleted: true });
    } catch (error) {
        return reportManagementError('faculty deletion', error);
    }
}

export const PATCH = withActivity(PATCHHandler);
export const DELETE = withActivity(DELETEHandler);
