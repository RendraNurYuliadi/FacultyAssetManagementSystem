import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import {
    displayFaculty,
    type FacultyDocument,
} from '@/lib/server/academic-catalog';
import { reportManagementError, requireAdmin } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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
    if (faculty.code.length > 40) {
        return 'Kode fakultas maksimal 40 karakter.';
    }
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

async function GETHandler() {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const faculties = await (await getDb())
            .collection<FacultyDocument>('faculties')
            .find({})
            .sort({ sortOrder: 1, name: 1 })
            .toArray();
        return NextResponse.json({
            faculties: faculties.map(displayFaculty),
        });
    } catch (error) {
        return reportManagementError('faculty listing', error);
    }
}

async function POSTHandler(request: Request) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const faculty = readFaculty(await request.formData());
        const validationError = validateFaculty(faculty);
        if (validationError) return errorResponse(validationError);

        const db = await getDb();
        const faculties = db.collection<FacultyDocument>('faculties');
        const duplicate = await faculties.findOne({
            $or: [
                { name: { $regex: `^${escapeRegex(faculty.name)}$`, $options: 'i' } },
                ...(faculty.code ? [{ code: faculty.code }] : []),
            ],
        });
        if (duplicate) return errorResponse('Nama atau kode fakultas sudah digunakan.', 409);

        const now = new Date();
        const result = await faculties.insertOne({
            _id: new ObjectId(),
            ...faculty,
            code: faculty.code || `FAK-${new ObjectId().toHexString().slice(-8).toUpperCase()}`,
            status: faculty.status as FacultyDocument['status'],
            createdAt: now,
            updatedAt: now,
        });
        const created = await faculties.findOne({ _id: result.insertedId });
        return NextResponse.json(
            { faculty: created ? displayFaculty(created) : null },
            { status: 201 },
        );
    } catch (error) {
        return reportManagementError('faculty creation', error);
    }
}

function escapeRegex(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
