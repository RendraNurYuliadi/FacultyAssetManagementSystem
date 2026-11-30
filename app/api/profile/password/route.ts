import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import {
    getSessionUser,
    hashSecret,
    verifySecret,
} from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { reportManagementError } from '@/lib/server/management';
import type { ManagedUserDocument } from '@/lib/server/user-management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function validationResponse(errors: Record<string, string>) {
    return NextResponse.json(
        { message: Object.values(errors)[0], errors },
        { status: 422 },
    );
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function PATCHHandler(request: Request) {
    try {
        const user = await getSessionUser();
        if (!user || !ObjectId.isValid(user.id)) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { message: 'Data perubahan password tidak valid.' },
                { status: 400 },
            );
        }
        if (!isRecord(body)) {
            return NextResponse.json(
                { message: 'Data perubahan password tidak valid.' },
                { status: 400 },
            );
        }

        const currentPassword =
            typeof body.current_password === 'string'
                ? body.current_password
                : '';
        const password =
            typeof body.password === 'string' ? body.password : '';
        const confirmation =
            typeof body.password_confirmation === 'string'
                ? body.password_confirmation
                : '';

        const errors: Record<string, string> = {};
        if (!currentPassword) {
            errors.current_password = 'Password saat ini wajib diisi.';
        } else if (currentPassword.length > 255) {
            errors.current_password = 'Password saat ini tidak valid.';
        }
        if (password.length < 8 || password.length > 255) {
            errors.password =
                'Password baru harus terdiri dari 8 hingga 255 karakter.';
        }
        if (password && password === currentPassword) {
            errors.password =
                'Password baru harus berbeda dari password saat ini.';
        }
        if (password !== confirmation) {
            errors.password_confirmation =
                'Konfirmasi password baru tidak sama.';
        }
        if (Object.keys(errors).length) return validationResponse(errors);

        const users = (await getDb()).collection<ManagedUserDocument>('users');
        const existing = await users.findOne(
            { _id: new ObjectId(user.id) },
            { projection: { passwordHash: 1 } },
        );
        if (!existing) {
            return NextResponse.json(
                { message: 'Data akun tidak ditemukan.' },
                { status: 404 },
            );
        }
        if (
            !existing.passwordHash ||
            !(await verifySecret(currentPassword, existing.passwordHash))
        ) {
            return validationResponse({
                current_password: 'Password saat ini tidak sesuai.',
            });
        }

        const updateResult = await users.updateOne(
            { _id: new ObjectId(user.id) },
            {
                $set: {
                    passwordHash: await hashSecret(password),
                    updatedAt: new Date(),
                },
            },
        );
        if (updateResult.matchedCount !== 1) {
            return NextResponse.json(
                { message: 'Data akun tidak ditemukan.' },
                { status: 404 },
            );
        }

        return NextResponse.json({
            message: 'Password berhasil diperbarui.',
        });
    } catch (error) {
        return reportManagementError('profile password update', error);
    }
}
export const PATCH = withActivity(PATCHHandler);
