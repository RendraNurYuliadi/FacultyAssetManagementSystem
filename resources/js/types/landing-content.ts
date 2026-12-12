export type LandingArticle = {
    id: string;
    title: string;
    category: string;
    tags: string[];
    excerpt: string;
    content: string;
    images: string[];
    uploadedImages?: string[];
    imageUrls?: string[];
    coverImageIndex: number;
    sortOrder: number;
    isPublished: boolean;
    createdAt: string;
    updatedAt: string;
};

export type LandingFAQ = {
    id: string;
    question: string;
    answer: string;
    showOnLanding: boolean;
    sortOrder: number;
    createdAt: string;
    updatedAt: string;
};

export type LandingTestimonial = {
    id: string;
    name: string;
    position: string;
    institution: string;
    quote: string;
    image: string;
    showOnLanding: boolean;
    sortOrder: number;
    submittedByName: string | null;
    submitterEmail: string | null;
    createdAt: string;
    updatedAt: string;
};

export type PublicLandingTestimonial = Pick<
    LandingTestimonial,
    'id' | 'name' | 'position' | 'institution' | 'quote' | 'image'
>;

export type EmailSubscription = {
    id: string;
    email: string;
    subscribedAt: string;
};

export type ContactSubmissionStatus =
    | 'Baru'
    | 'Dibaca'
    | 'Ditindaklanjuti';

export type ContactSubmission = {
    id: string;
    name: string;
    email: string;
    category: string;
    subject: string;
    message: string;
    status: ContactSubmissionStatus;
    createdAt: string;
    updatedAt: string;
};

export const contactCategories = [
    'Informasi Umum',
    'Peminjaman Aset',
    'Pengembalian Aset',
    'Ketersediaan Aset',
    'Kondisi dan Kerusakan Aset',
    'Maintenance',
    'Lainnya',
] as const;
