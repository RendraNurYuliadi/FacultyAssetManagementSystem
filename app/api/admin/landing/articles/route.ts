import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { readImageUrls } from '@/lib/server/image-url';
import {
    handleManagementImageError,
    removeOldManagementImage,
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

async function GETHandler() {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const articles = await (
            await getDb()
        )
            .collection<LandingArticleDocument>('landing_articles')
            .find({})
            .sort({ sortOrder: 1, createdAt: -1 })
            .limit(200)
            .toArray();
        return NextResponse.json({
            articles: articles.map(displayLandingArticle),
        });
    } catch (error) {
        return reportManagementError('landing article management listing', error);
    }
}

async function POSTHandler(request: Request) {
    const storedImages: string[] = [];
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const form = await request.formData();
        const { article, error } = readLandingArticleForm(form);
        if (error) return errorResponse(error);
        const { urls: imageUrls, error: imageUrlError } = readImageUrls(
            form,
            maximumArticleImages,
        );
        if (imageUrlError) return errorResponse(imageUrlError);
        const { files, error: imageError } = readImageFiles(form);
        if (imageError) return errorResponse(imageError);
        const imageCount = files.length > 0 ? files.length : imageUrls.length;
        if (article.coverImageIndex >= Math.max(imageCount, 1)) {
            return errorResponse('Pilih gambar sampul yang tersedia.');
        }

        for (const file of files) {
            storedImages.push(await storeManagementImage(file, 'articles'));
        }

        const now = new Date();
        const document: LandingArticleDocument = {
            _id: new ObjectId(),
            ...article,
            images: storedImages,
            imageUrls,
            createdAt: now,
            updatedAt: now,
        };
        await (await getDb())
            .collection<LandingArticleDocument>('landing_articles')
            .insertOne(document);
        return NextResponse.json(
            { article: displayLandingArticle(document) },
            { status: 201 },
        );
    } catch (error) {
        await Promise.all(storedImages.map((image) => removeOldManagementImage(image)));
        const imageError = handleManagementImageError(error);
        if (imageError) return imageError;
        return reportManagementError('landing article creation', error);
    }
}

export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
