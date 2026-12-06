import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { type FacultyDocument } from '@/lib/server/academic-catalog';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const faculties = await (await getDb())
            .collection<FacultyDocument>('faculties')
            .find({ status: 'Aktif' })
            .sort({ sortOrder: 1, name: 1 })
            .toArray();
        return NextResponse.json({
            faculties: faculties.map((faculty) => ({
                id: faculty._id.toString(),
                code: faculty.code,
                name: faculty.name,
                description: faculty.description ?? '',
            })),
        });
    } catch (error) {
        return reportManagementError('public faculty listing', error);
    }
}
