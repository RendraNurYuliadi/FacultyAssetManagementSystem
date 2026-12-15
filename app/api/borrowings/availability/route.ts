import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type SelectedAsset = { id: string; quantity: number };

function isValidDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

function parseSelections(value: string | null): SelectedAsset[] | null {
    if (!value) return null;

    try {
        const parsed: unknown = JSON.parse(value);
        if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 20) {
            return null;
        }

        const selections = parsed.map((item) => {
            if (
                typeof item !== 'object' ||
                item === null ||
                !('id' in item) ||
                typeof item.id !== 'string' ||
                !ObjectId.isValid(item.id) ||
                !('quantity' in item) ||
                typeof item.quantity !== 'number' ||
                !Number.isSafeInteger(item.quantity) ||
                item.quantity < 1
            ) {
                return null;
            }
            return { id: item.id, quantity: item.quantity };
        });

        if (selections.some((item) => item === null)) return null;
        const validSelections = selections.filter(
            (item): item is SelectedAsset => item !== null,
        );
        return new Set(validSelections.map((item) => item.id)).size ===
            validSelections.length
            ? validSelections
            : null;
    } catch {
        return null;
    }
}

async function GETHandler(request: Request) {
    try {
        const user = await getSessionUser();
        if (!user) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        const params = new URL(request.url).searchParams;
        const start = params.get('start') ?? '';
        const startTime = params.get('startTime') ?? '';
        const end = params.get('end') ?? '';
        const endTime = params.get('endTime') ?? '';
        const selections = parseSelections(params.get('assets'));
        if (
            !isValidDate(start) ||
            !isValidDate(end) ||
            !/^\d{2}:\d{2}$/.test(startTime) ||
            !/^\d{2}:\d{2}$/.test(endTime) ||
            end < start ||
            (end === start && endTime <= startTime) ||
            !selections
        ) {
            return NextResponse.json(
                { message: 'Jadwal atau daftar aset untuk pemeriksaan tidak valid.' },
                { status: 400 },
            );
        }

        const availability = await getBorrowingAssetAvailability(
            await getDb(),
            { start, startTime, end, endTime },
            selections.map(({ id }) => new ObjectId(id)),
        );
        const byId = new Map(availability.map((asset) => [asset.id, asset]));

        return NextResponse.json({
            availability: selections.map((selection) => {
                const asset = byId.get(selection.id);
                if (!asset) {
                    return {
                        id: selection.id,
                        requestedQuantity: selection.quantity,
                        status: 'Tidak ditemukan',
                        totalQuantity: 0,
                        reservedQuantity: 0,
                        availableQuantity: 0,
                        canBorrow: false,
                    };
                }

                return {
                    id: asset.id,
                    code: asset.code,
                    name: asset.name,
                    type: asset.type,
                    requestedQuantity: selection.quantity,
                    status: asset.status,
                    totalQuantity: asset.totalQuantity,
                    reservedQuantity: asset.reservedQuantity,
                    maintenanceQuantity: asset.maintenanceQuantity,
                    availableQuantity: asset.availableQuantity,
                    canBorrow:
                        asset.status !== 'Tidak Aktif' &&
                        asset.availableQuantity >= selection.quantity,
                };
            }),
        });
    } catch (error) {
        return reportManagementError('borrowing availability check', error);
    }
}

export const GET = withActivity(GETHandler);
