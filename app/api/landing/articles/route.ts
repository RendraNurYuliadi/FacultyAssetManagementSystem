import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    displayLandingArticle,
    type LandingArticleDocument,
} from '@/lib/server/landing-content';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const articles = await (
            await getDb()
        )
            .collection<LandingArticleDocument>('landing_articles')
            .find({ isPublished: true })
            .sort({ sortOrder: 1, createdAt: -1 })
            .limit(50)
            .toArray();
        return NextResponse.json({
            articles: articles.map(displayLandingArticle),
        });
    } catch (error) {
        return reportManagementError('published landing articles listing', error);
    }
}
