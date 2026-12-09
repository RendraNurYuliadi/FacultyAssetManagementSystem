import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import {
    handleManagementImageError,
    removeOldManagementImage,
    removeReplacedManagementImage,
    reportManagementError,
    storeManagementImage,
} from '@/lib/server/management';
import { getDb } from '@/lib/server/db';
import { readImageUrls } from '@/lib/server/image-url';
import {
    displayManagedUser,
    readUserProfile,
    userProfileFields,
    type ManagedUserDocument,
} from '@/lib/server/user-management';
import {
    optionalUserProfileKeys,
    validateManagedUserProfile,
} from '@/lib/server/user-profile';
import { validateAcademicProfile } from '@/lib/server/academic-catalog';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function validationResponse(errors: Record<string, string>) {
    return NextResponse.json(
        { message: Object.values(errors)[0], errors },
        { status: 422 },
    );
}

function isDuplicateKey(error: unknown) {
    return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
    );
}

async function GETHandler(_request: Request) {
    try {
        const user = await getSessionUser();
        if (!user || !ObjectId.isValid(user.id)) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        const record = await (await getDb())
            .collection<ManagedUserDocument>('users')
            .findOne({ _id: new ObjectId(user.id) });
        if (!record) {
            return NextResponse.json(
                { message: 'Data akun tidak ditemukan.' },
                { status: 404 },
            );
        }

        return NextResponse.json({ user: displayManagedUser(record) });
    } catch (error) {
        return reportManagementError('profile retrieval', error);
    }
}

async function PATCHHandler(request: Request) {
    let storedImage: string | undefined;
    let profilePersisted = false;
    try {
        const user = await getSessionUser();
        if (!user || !ObjectId.isValid(user.id)) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        const form = await request.formData();
        const profile = readUserProfile(form);
        const photo = form.get('photo');
        const { urls: imageUrls, error: imageUrlError } = readImageUrls(
            form,
            1,
        );
        const removePhoto = form.get('removePhoto') === 'true';
        const errors = validateManagedUserProfile(profile, user.role);
        if (photo !== null && !(photo instanceof File)) {
            errors.photo = 'File foto profil harus berupa gambar.';
        }
        if (imageUrlError) errors.photo = imageUrlError;
        if (Object.keys(errors).length) return validationResponse(errors);

        const db = await getDb();
        const users = db.collection<ManagedUserDocument>('users');
        const userId = new ObjectId(user.id);
        const existing = await users.findOne({ _id: userId });
        if (!existing) {
            return NextResponse.json(
                { message: 'Data akun tidak ditemukan.' },
                { status: 404 },
            );
        }
        if (
            profile.faculty !== (existing.faculty ?? '') ||
            profile.study_program !== (existing.study_program ?? '')
        ) {
            Object.assign(errors, await validateAcademicProfile(db, profile));
            if (Object.keys(errors).length) return validationResponse(errors);
        }
        if (
            profile.email !== existing.email &&
            (await users.findOne(
                { email: profile.email, _id: { $ne: userId } },
                { projection: { _id: 1 } },
            ))
        ) {
            return validationResponse({ email: 'Email sudah digunakan.' });
        }
        if (
            profile.identity_number &&
            profile.identity_number !== existing.identity_number &&
            (await users.findOne(
                {
                    identity_number: profile.identity_number,
                    _id: { $ne: userId },
                },
                { projection: { _id: 1 } },
            ))
        ) {
            return validationResponse({
                identity_number: 'NIM/NIP/NIK sudah digunakan.',
            });
        }

        if (photo instanceof File && photo.size > 0) {
            storedImage = await storeManagementImage(photo, 'users');
        }

        const update: Record<string, unknown> = {
            ...userProfileFields(profile, user.role),
            name: profile.name,
            email: profile.email,
            phone: profile.phone,
            updatedAt: new Date(),
            imageUrls,
        };
        const unset: Record<string, ''> = Object.fromEntries(
            optionalUserProfileKeys
                .filter((key) => !profile[key])
                .map((key) => [key, '']),
        );
        if (storedImage) {
            update.avatar = storedImage;
            update.hasAvatar = true;
        } else if (removePhoto) {
            unset.avatar = '';
            unset.hasAvatar = '';
        }

        const updateDocument: {
            $set: Record<string, unknown>;
            $unset?: Record<string, ''>;
        } = { $set: update };
        if (Object.keys(unset).length) updateDocument.$unset = unset;
        await users.updateOne({ _id: userId }, updateDocument);
        profilePersisted = true;

        if (storedImage || removePhoto) {
            await removeReplacedManagementImage(existing.avatar, storedImage);
        }

        const saved = await users.findOne({ _id: userId });
        if (!saved) {
            return NextResponse.json(
                { message: 'Profil tersimpan, tetapi data terbaru tidak dapat dibaca.' },
                { status: 500 },
            );
        }
        return NextResponse.json({ user: displayManagedUser(saved) });
    } catch (error) {
        if (storedImage && !profilePersisted) {
            await removeOldManagementImage(storedImage);
        }
        const imageError = handleManagementImageError(error);
        if (imageError) return imageError;
        if (isDuplicateKey(error)) {
            return validationResponse({
                email: 'Email atau NIM/NIP sudah digunakan.',
            });
        }
        return reportManagementError('profile update', error);
    }
}
export const GET = withActivity(GETHandler);
export const PATCH = withActivity(PATCHHandler);
