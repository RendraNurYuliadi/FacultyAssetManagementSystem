import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { readImageUrls } from '@/lib/server/image-url';
import {
    handleManagementImageError,
    removeOldManagementImage,
    removeReplacedManagementImage,
    reportManagementError,
    requireAdmin,
    storeManagementImage,
} from '@/lib/server/management';
import {
    displayLandingArticle,
    maximumArticleImageBytes,
    maximumArticleImages,
    readLandingArticleForm,
    type LandingArticleDocument,
} from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

function readImageFiles(form: FormData) {
    const values = form.getAll('images');
    if (values.some((value) => !(value instanceof File))) {
        return { files: [], error: 'Berkas gambar artikel tidak valid.' };
    }
    const files = values.filter(
        (value): value is File => value instanceof File && value.size > 0,
    );
    if (files.length > maximumArticleImages) {
        return {
            files,
            error: `Maksimal ${maximumArticleImages} gambar untuk setiap artikel.`,
        };
    }
    if (
        files.reduce((total, file) => total + file.size, 0) >
        maximumArticleImageBytes
    ) {
        return {
            files,
            error: 'Ukuran gabungan gambar maksimal 20 MB.',
        };
    }
    return { files, error: null };
}

function readKeptImages(form: FormData, currentImages: string[]) {
    const value = form.get('existingImages');
    if (typeof value !== 'string') {
        return { images: [], error: 'Daftar gambar artikel tidak valid.' };
    }
    let parsed: unknown;
    try {
        parsed = JSON.parse(value);
    } catch {
        return { images: [], error: 'Daftar gambar artikel tidak valid.' };
    }
    if (
        !Array.isArray(parsed) ||
        parsed.some(
            (image) =>
                typeof image !== 'string' || !currentImages.includes(image),
        ) ||
        new Set(parsed).size !== parsed.length
    ) {
        return { images: [], error: 'Daftar gambar artikel tidak valid.' };
    }
    return { images: parsed as string[], error: null };
}

async function PATCHHandler(request: Request, { params }: RouteContext) {
    const storedImages: string[] = [];
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return errorResponse('ID artikel tidak valid.', 400);
        }

        const db = await getDb();
        const collection =
            db.collection<LandingArticleDocument>('landing_articles');
        const articleId = new ObjectId(id);
        const existing = await collection.findOne({ _id: articleId });
        if (!existing) return errorResponse('Artikel tidak ditemukan.', 404);

        const form = await request.formData();
        const { article, error } = readLandingArticleForm(form);
        if (error) return errorResponse(error);
        const { urls: imageUrls, error: imageUrlError } = readImageUrls(
            form,
            maximumArticleImages,
        );
        if (imageUrlError) return errorResponse(imageUrlError);
        const currentImages = existing.images ?? [];
        const { images: keptImages, error: keptImagesError } = readKeptImages(
            form,
            currentImages,
        );
        if (keptImagesError) return errorResponse(keptImagesError);
        const { files, error: imageError } = readImageFiles(form);
        if (imageError) return errorResponse(imageError);
        if (keptImages.length + files.length > maximumArticleImages) {
            return errorResponse(
                `Maksimal ${maximumArticleImages} gambar untuk setiap artikel.`,
            );
        }
        const uploadedImageCount = keptImages.length + files.length;
        const imageCount =
            uploadedImageCount > 0 ? uploadedImageCount : imageUrls.length;
        if (article.coverImageIndex >= Math.max(imageCount, 1)) {
            return errorResponse('Pilih gambar sampul yang tersedia.');
        }

        for (const file of files) {
            storedImages.push(await storeManagementImage(file, 'articles'));
        }
        const images = [...keptImages, ...storedImages];
        const updatedAt = new Date();
        const updated: LandingArticleDocument = {
            ...existing,
            ...article,
            images,
            imageUrls,
            updatedAt,
        };
        const updateResult = await collection.updateOne(
            { _id: articleId },
            { $set: { ...article, images, imageUrls, updatedAt } },
        );
        if (!updateResult.matchedCount) {
            await Promise.all(
                storedImages.map((image) => removeOldManagementImage(image)),
            );
            return errorResponse('Artikel tidak ditemukan.', 404);
        }
        await Promise.all(
            currentImages
                .filter((image) => !images.includes(image))
                .map((image) => removeReplacedManagementImage(image)),
        );
        return NextResponse.json({ article: displayLandingArticle(updated) });
    } catch (error) {
        await Promise.all(storedImages.map((image) => removeOldManagementImage(image)));
        const imageError = handleManagementImageError(error);
        if (imageError) return imageError;
        return reportManagementError('landing article update', error);
    }
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return errorResponse('ID artikel tidak valid.', 400);
        }

        const db = await getDb();
        const collection =
            db.collection<LandingArticleDocument>('landing_articles');
        const articleId = new ObjectId(id);
        const article = await collection.findOne({ _id: articleId });
        if (!article) return errorResponse('Artikel tidak ditemukan.', 404);
        await collection.deleteOne({ _id: articleId });
        await Promise.all(
            (article.images ?? []).map((image) =>
                removeOldManagementImage(image),
            ),
        );
        return NextResponse.json({ message: 'Artikel dihapus.' });
    } catch (error) {
        return reportManagementError('landing article deletion', error);
    }
}

export const PATCH = withActivity(PATCHHandler);
export const DELETE = withActivity(DELETEHandler);
