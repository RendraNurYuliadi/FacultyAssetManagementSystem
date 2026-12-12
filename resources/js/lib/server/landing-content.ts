import 'server-only';
import { ObjectId } from 'mongodb';
import type {
    ContactSubmission,
    ContactSubmissionStatus,
    EmailSubscription,
    LandingArticle,
    LandingFAQ,
    LandingTestimonial,
    PublicLandingTestimonial,
} from '../../types/landing-content';
import {
    isExternalImageUrl,
    isManagementImageUrl,
    safeExternalImageUrls,
} from './image-url';

export type LandingArticleDocument = Omit<
    LandingArticle,
    'id' | 'uploadedImages' | 'imageUrls' | 'createdAt' | 'updatedAt'
> & {
    _id: ObjectId;
    imageUrls?: string[];
    createdAt: Date;
    updatedAt: Date;
};

export type LandingFAQDocument = Omit<
    LandingFAQ,
    'id' | 'createdAt' | 'updatedAt'
> & {
    _id: ObjectId;
    createdAt: Date;
    updatedAt: Date;
};

export type ContactSubmissionDocument = Omit<
    ContactSubmission,
    'id' | 'createdAt' | 'updatedAt'
> & {
    _id: ObjectId;
    createdAt: Date;
    updatedAt: Date;
};

export type LandingTestimonialDocument = Omit<
    LandingTestimonial,
    'id' | 'createdAt' | 'updatedAt'
> & {
    _id: ObjectId;
    submittedById: ObjectId | null;
    createdAt: Date;
    updatedAt: Date;
};

export type EmailSubscriptionDocument = Omit<
    EmailSubscription,
    'id' | 'subscribedAt'
> & {
    _id: ObjectId;
    consentAt: Date;
    subscribedAt: Date;
};

export const defaultFAQDisplayLimit = 8;
export const defaultTestimonialDisplayLimit = 10;
export const maximumArticleImages = 10;
export const maximumArticleImageBytes = 20 * 1024 * 1024;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type LandingArticleInput = Omit<
    LandingArticle,
    | 'id'
    | 'images'
    | 'uploadedImages'
    | 'imageUrls'
    | 'createdAt'
    | 'updatedAt'
>;

export type LandingFAQInput = Pick<
    LandingFAQ,
    'question' | 'answer' | 'showOnLanding' | 'sortOrder'
>;

export type LandingTestimonialInput = Pick<
    LandingTestimonial,
    | 'name'
    | 'position'
    | 'institution'
    | 'quote'
    | 'image'
    | 'showOnLanding'
    | 'sortOrder'
>;

const maximumTestimonialImageLength = 7 * 1024 * 1024;
const dataImagePattern =
    /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function safeTestimonialImage(value: unknown) {
    if (
        typeof value !== 'string' ||
        value.length > maximumTestimonialImageLength
    ) {
        return '';
    }

    return isManagementImageUrl(value, 'testimonials') ||
        isManagementImageUrl(value, 'users') ||
        isExternalImageUrl(value) ||
        dataImagePattern.test(value)
        ? value
        : '';
}

export function readLandingTestimonial(payload: unknown) {
    if (typeof payload !== 'object' || payload === null) {
        return { testimonial: null, error: 'Data testimoni tidak valid.' };
    }

    const form = payload instanceof FormData ? payload : null;
    const input = payload as Record<string, unknown>;
    const readValue = (key: string) =>
        form ? form.get(key) : input[key];
    const nameValue = readValue('name');
    const positionValue = readValue('position');
    const institutionValue = readValue('institution');
    const quoteValue = readValue('quote');
    const imageValue = readValue('image');
    const showValue = readValue('showOnLanding');
    const sortValue = readValue('sortOrder');
    const name = typeof nameValue === 'string' ? nameValue.trim() : '';
    const position =
        typeof positionValue === 'string' ? positionValue.trim() : '';
    const institution =
        typeof institutionValue === 'string'
            ? institutionValue.trim()
            : '';
    const quote = typeof quoteValue === 'string' ? quoteValue.trim() : '';
    const image = typeof imageValue === 'string' ? imageValue.trim() : '';
    const showOnLanding =
        showValue === 'true'
            ? true
            : showValue === 'false'
              ? false
              : showValue;
    const sortOrder =
        typeof sortValue === 'string' && sortValue.trim()
            ? Number(sortValue)
            : sortValue;

    if (name.length < 2 || name.length > 100) {
        return {
            testimonial: null,
            error: 'Nama harus berisi 2–100 karakter.',
        };
    }
    if (position.length > 100 || institution.length > 150) {
        return {
            testimonial: null,
            error: 'Jabatan maksimal 100 dan instansi maksimal 150 karakter.',
        };
    }
    if (image && !safeTestimonialImage(image)) {
        return {
            testimonial: null,
            error: 'Foto testimoni harus berupa URL gambar yang aman.',
        };
    }
    if (quote.length < 10 || quote.length > 1200) {
        return {
            testimonial: null,
            error: 'Testimoni harus berisi 10–1.200 karakter.',
        };
    }
    if (typeof showOnLanding !== 'boolean') {
        return {
            testimonial: null,
            error: 'Pilih status tampil testimoni.',
        };
    }
    if (
        typeof sortOrder !== 'number' ||
        !Number.isSafeInteger(sortOrder) ||
        sortOrder < 1 ||
        sortOrder > 9999
    ) {
        return {
            testimonial: null,
            error: 'Urutan testimoni harus dari 1 sampai 9.999.',
        };
    }

    const testimonial: LandingTestimonialInput = {
        name,
        position,
        institution,
        quote,
        image,
        showOnLanding,
        sortOrder,
    };
    return { testimonial, error: null };
}

export function readTestimonialSubmission(payload: unknown) {
    if (typeof payload !== 'object' || payload === null) {
        return { submission: null, error: 'Data testimoni tidak valid.' };
    }
    const input = payload as Record<string, unknown>;
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const position =
        typeof input.position === 'string' ? input.position.trim() : '';
    const institution =
        typeof input.institution === 'string' ? input.institution.trim() : '';
    const quote = typeof input.quote === 'string' ? input.quote.trim() : '';

    if (name.length < 2 || name.length > 100) {
        return {
            submission: null,
            error: 'Nama harus berisi 2–100 karakter.',
        };
    }
    if (position.length > 100 || institution.length > 150) {
        return {
            submission: null,
            error: 'Jabatan maksimal 100 dan instansi maksimal 150 karakter.',
        };
    }
    if (quote.length < 10 || quote.length > 1200) {
        return {
            submission: null,
            error: 'Testimoni harus berisi 10–1.200 karakter.',
        };
    }

    return {
        submission: { name, position, institution, quote },
        error: null,
    };
}

export function readEmailSubscription(payload: unknown) {
    if (typeof payload !== 'object' || payload === null) {
        return { email: null, error: 'Alamat email tidak valid.' };
    }
    const input = payload as Record<string, unknown>;
    const email =
        typeof input.email === 'string'
            ? input.email.trim().toLowerCase()
            : '';
    if (email.length > 254 || !emailPattern.test(email)) {
        return { email: null, error: 'Masukkan alamat email yang valid.' };
    }
    if (input.consent !== true) {
        return {
            email: null,
            error: 'Persetujuan menerima informasi melalui email wajib dicentang.',
        };
    }
    return { email, error: null };
}

export function readLandingFAQ(payload: unknown) {
    if (typeof payload !== 'object' || payload === null) {
        return { faq: null, error: 'Data FAQ tidak valid.' };
    }
    if (
        !('question' in payload) ||
        typeof payload.question !== 'string' ||
        !('answer' in payload) ||
        typeof payload.answer !== 'string' ||
        !('showOnLanding' in payload) ||
        typeof payload.showOnLanding !== 'boolean' ||
        !('sortOrder' in payload) ||
        typeof payload.sortOrder !== 'number'
    ) {
        return {
            faq: null,
            error: 'Lengkapi pertanyaan, jawaban, urutan, dan status tampil.',
        };
    }
    const faq: LandingFAQInput = {
        question: payload.question.trim(),
        answer: payload.answer.trim(),
        showOnLanding: payload.showOnLanding,
        sortOrder: payload.sortOrder,
    };
    if (faq.question.length < 5 || faq.question.length > 250) {
        return {
            faq: null,
            error: 'Pertanyaan harus berisi 5–250 karakter.',
        };
    }
    if (faq.answer.length < 5 || faq.answer.length > 3000) {
        return { faq: null, error: 'Jawaban harus berisi 5–3.000 karakter.' };
    }
    if (
        !Number.isSafeInteger(faq.sortOrder) ||
        faq.sortOrder < 1 ||
        faq.sortOrder > 9999
    ) {
        return {
            faq: null,
            error: 'Urutan FAQ harus berupa angka dari 1 sampai 9.999.',
        };
    }
    return { faq, error: null };
}

export function readLandingArticleForm(form: FormData) {
    const text = (key: string) => {
        const value = form.get(key);
        return typeof value === 'string' ? value.trim() : '';
    };
    const sortOrder = Number(text('sortOrder'));
    const coverImageIndex = Number(text('coverImageIndex'));
    const publishedValue = text('isPublished');
    const tags = [
        ...new Set(
            text('tags')
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean),
        ),
    ];
    const article: LandingArticleInput = {
        title: text('title'),
        category: text('category'),
        tags,
        excerpt: text('excerpt'),
        content: text('content'),
        coverImageIndex,
        sortOrder,
        isPublished: publishedValue === 'true',
    };

    if (article.title.length < 3 || article.title.length > 200) {
        return {
            article,
            error: 'Judul artikel harus berisi 3–200 karakter.',
        };
    }
    if (!article.category || article.category.length > 80) {
        return { article, error: 'Kategori artikel wajib diisi (maksimal 80 karakter).' };
    }
    if (
        article.tags.length > 10 ||
        article.tags.some((tag) => tag.length < 2 || tag.length > 40)
    ) {
        return {
            article,
            error: 'Tags maksimal 10 item, dengan panjang masing-masing 2–40 karakter.',
        };
    }
    if (article.excerpt.length < 5 || article.excerpt.length > 400) {
        return {
            article,
            error: 'Ringkasan artikel harus berisi 5–400 karakter.',
        };
    }
    if (article.content.length < 10 || article.content.length > 20_000) {
        return {
            article,
            error: 'Isi artikel harus berisi 10–20.000 karakter.',
        };
    }
    if (
        !Number.isSafeInteger(article.sortOrder) ||
        article.sortOrder < 0 ||
        article.sortOrder > 9999
    ) {
        return { article, error: 'Urutan artikel tidak valid.' };
    }
    if (
        !Number.isSafeInteger(article.coverImageIndex) ||
        article.coverImageIndex < 0
    ) {
        return { article, error: 'Gambar sampul tidak valid.' };
    }
    if (publishedValue !== 'true' && publishedValue !== 'false') {
        return { article, error: 'Status publikasi artikel tidak valid.' };
    }
    return { article, error: null };
}

export function validArticleImagePath(value: string) {
    return isManagementImageUrl(value, 'articles');
}

function isoDate(value: Date | string | undefined) {
    if (value instanceof Date) return value.toISOString();
    return typeof value === 'string' ? value : '';
}

export function displayLandingArticle(
    article: LandingArticleDocument,
): LandingArticle {
    const uploadedImages = Array.isArray(article.images)
        ? article.images.filter(
              (image): image is string =>
                  typeof image === 'string' && validArticleImagePath(image),
          )
        : [];
    const imageUrls = safeExternalImageUrls(
        article.imageUrls,
        maximumArticleImages,
    );
    const images =
        uploadedImages.length > 0 ? uploadedImages : imageUrls;
    return {
        id: article._id.toString(),
        title: article.title,
        category: article.category,
        tags: Array.isArray(article.tags)
            ? [
                  ...new Set(
                      article.tags.filter(
                          (tag): tag is string =>
                              typeof tag === 'string' &&
                              tag.trim().length >= 2 &&
                              tag.trim().length <= 40,
                      ),
                  ),
              ].slice(0, 10)
            : [],
        excerpt: article.excerpt,
        content: article.content,
        images,
        uploadedImages,
        imageUrls,
        coverImageIndex:
            Number.isSafeInteger(article.coverImageIndex) &&
            article.coverImageIndex >= 0 &&
            article.coverImageIndex < images.length
                ? article.coverImageIndex
                : 0,
        sortOrder: article.sortOrder,
        isPublished: article.isPublished,
        createdAt: isoDate(article.createdAt),
        updatedAt: isoDate(article.updatedAt),
    };
}

export function displayLandingFAQ(faq: LandingFAQDocument): LandingFAQ {
    return {
        id: faq._id.toString(),
        question: faq.question,
        answer: faq.answer,
        showOnLanding: faq.showOnLanding,
        sortOrder: faq.sortOrder,
        createdAt: isoDate(faq.createdAt),
        updatedAt: isoDate(faq.updatedAt),
    };
}

export function displayLandingTestimonial(
    testimonial: LandingTestimonialDocument,
): LandingTestimonial {
    return {
        id: testimonial._id.toString(),
        name: testimonial.name,
        position: testimonial.position,
        institution: testimonial.institution,
        quote: testimonial.quote,
        image: safeTestimonialImage(testimonial.image),
        showOnLanding: testimonial.showOnLanding,
        sortOrder: testimonial.sortOrder,
        submittedByName: testimonial.submittedByName,
        submitterEmail: testimonial.submitterEmail,
        createdAt: isoDate(testimonial.createdAt),
        updatedAt: isoDate(testimonial.updatedAt),
    };
}

export function displayPublicLandingTestimonial(
    testimonial: LandingTestimonialDocument,
): PublicLandingTestimonial {
    return {
        id: testimonial._id.toString(),
        name: testimonial.name,
        position: testimonial.position,
        institution: testimonial.institution,
        quote: testimonial.quote,
        image: safeTestimonialImage(testimonial.image),
    };
}

export function displayEmailSubscription(
    subscription: EmailSubscriptionDocument,
): EmailSubscription {
    return {
        id: subscription._id.toString(),
        email: subscription.email,
        subscribedAt: isoDate(subscription.subscribedAt),
    };
}

export function displayContactSubmission(
    submission: ContactSubmissionDocument,
): ContactSubmission {
    return {
        id: submission._id.toString(),
        name: submission.name,
        email: submission.email,
        category: submission.category,
        subject: submission.subject,
        message: submission.message,
        status: submission.status,
        createdAt: isoDate(submission.createdAt),
        updatedAt: isoDate(submission.updatedAt),
    };
}

export function isContactSubmissionStatus(
    value: unknown,
): value is ContactSubmissionStatus {
    return (
        value === 'Baru' ||
        value === 'Dibaca' ||
        value === 'Ditindaklanjuti'
    );
}
