import 'server-only';
import { ObjectId, type Db } from 'mongodb';
import type { UserProfileInput } from './user-profile';

export type FacultyDocument = {
    _id: ObjectId;
    code: string;
    name: string;
    description?: string;
    sortOrder?: number;
    status: 'Aktif' | 'Tidak Aktif';
    createdAt: Date;
    updatedAt: Date;
};

export type StudyProgramDocument = {
    _id: ObjectId;
    code: string;
    name: string;
    facultyId: string;
    status: 'Aktif' | 'Tidak Aktif';
    createdAt: Date;
    updatedAt: Date;
};

export const defaultFaculties = [
    {
        code: 'FKIP',
        name: 'Fakultas Keguruan dan Ilmu Pendidikan',
        description:
            'Mengembangkan kompetensi pendidikan, pengajaran, dan tenaga pendidik profesional.',
        sortOrder: 1,
    },
    {
        code: 'FIB',
        name: 'Fakultas Ilmu Budaya',
        description:
            'Mendorong pengembangan ilmu bahasa, sastra, budaya, dan wawasan global.',
        sortOrder: 2,
    },
    {
        code: 'FEB',
        name: 'Fakultas Ekonomi dan Bisnis',
        description:
            'Mempelajari bidang ekonomi, manajemen, akuntansi, dan kewirausahaan.',
        sortOrder: 3,
    },
    {
        code: 'FISIP',
        name: 'Fakultas Ilmu Sosial dan Ilmu Politik',
        description:
            'Berfokus pada ilmu sosial, administrasi publik, dan tata kelola pemerintahan.',
        sortOrder: 4,
    },
    {
        code: 'FIKES',
        name: 'Fakultas Ilmu Kesehatan',
        description:
            'Mengembangkan keilmuan dan kompetensi di bidang kesehatan masyarakat dan keperawatan.',
        sortOrder: 5,
    },
    {
        code: 'FTI',
        name: 'Fakultas Teknologi Informasi',
        description:
            'Mengembangkan kompetensi informatika, sistem informasi, dan teknologi digital.',
        sortOrder: 6,
    },
] as const;

export const defaultStudyPrograms = [
    { facultyCode: 'FKIP', code: 'FKIP-01', name: 'Pendidikan Guru Sekolah Dasar' },
    {
        facultyCode: 'FKIP',
        code: 'FKIP-02',
        name: 'Pendidikan Jasmani Kesehatan dan Rekreasi',
    },
    { facultyCode: 'FKIP', code: 'FKIP-03', name: 'Pendidikan Bahasa Indonesia (S2)' },
    { facultyCode: 'FKIP', code: 'FKIP-04', name: 'Pendidikan Matematika (S2)' },
    {
        facultyCode: 'FKIP',
        code: 'FKIP-05',
        name: 'Pendidikan Bahasa dan Sastra Indonesia',
    },
    { facultyCode: 'FKIP', code: 'FKIP-06', name: 'Pendidikan Matematika' },
    {
        facultyCode: 'FKIP',
        code: 'FKIP-07',
        name: 'Pendidikan Guru Pendidikan Anak Usia Dini',
    },
    { facultyCode: 'FKIP', code: 'FKIP-08', name: 'Pendidikan Teknik Mesin' },
    { facultyCode: 'FISIP', code: 'FISIP-01', name: 'Administrasi Publik' },
    { facultyCode: 'FISIP', code: 'FISIP-02', name: 'Administrasi Publik (S2)' },
    { facultyCode: 'FIKES', code: 'FIKES-01', name: 'Kesehatan Masyarakat' },
    { facultyCode: 'FIKES', code: 'FIKES-02', name: 'Ilmu Keperawatan' },
    { facultyCode: 'FIKES', code: 'FIKES-03', name: 'Ners' },
    { facultyCode: 'FEB', code: 'FEB-01', name: 'Akuntansi' },
    { facultyCode: 'FEB', code: 'FEB-02', name: 'Manajemen (S2)' },
    { facultyCode: 'FEB', code: 'FEB-03', name: 'Manajemen' },
    { facultyCode: 'FIB', code: 'FIB-01', name: 'Sastra Inggris' },
    { facultyCode: 'FTI', code: 'FTI-01', name: 'Sistem Informasi' },
    { facultyCode: 'FTI', code: 'FTI-02', name: 'Informatika' },
] as const;

export async function seedDefaultAcademicCatalog(db: Db) {
    const faculties = db.collection<FacultyDocument>('faculties');
    const programs = db.collection<StudyProgramDocument>('study_programs');
    const facultyIds = new Map<string, string>();
    let insertedFaculties = 0;
    let insertedPrograms = 0;

    for (const faculty of defaultFaculties) {
        let existing = await faculties.findOne({ code: faculty.code });
        if (existing && existing.name !== faculty.name) {
            throw new Error(
                `Kode fakultas ${faculty.code} sudah digunakan oleh data lain.`,
            );
        }
        existing ??= await faculties.findOne({ name: faculty.name });
        if (existing) {
            await faculties.updateOne(
                { _id: existing._id },
                {
                    $set: {
                        ...faculty,
                        updatedAt: new Date(),
                    },
                },
            );
        } else {
            const now = new Date();
            const result = await faculties.insertOne({
                _id: new ObjectId(),
                ...faculty,
                status: 'Aktif',
                createdAt: now,
                updatedAt: now,
            });
            existing = await faculties.findOne({ _id: result.insertedId });
            insertedFaculties += 1;
        }
        if (!existing) {
            throw new Error(`Data fakultas ${faculty.name} gagal disimpan.`);
        }
        facultyIds.set(faculty.code, existing._id.toString());
    }

    for (const program of defaultStudyPrograms) {
        const facultyId = facultyIds.get(program.facultyCode);
        if (!facultyId) {
            throw new Error(
                `Fakultas induk ${program.facultyCode} tidak ditemukan.`,
            );
        }
        let existing = await programs.findOne({
            facultyId,
            $or: [{ code: program.code }, { name: program.name }],
        });
        if (existing && existing.name !== program.name) {
            throw new Error(
                `Kode program studi ${program.code} sudah digunakan oleh data lain.`,
            );
        }
        if (existing) {
            await programs.updateOne(
                { _id: existing._id },
                { $set: { code: program.code, updatedAt: new Date() } },
            );
        } else {
            const now = new Date();
            const result = await programs.insertOne({
                _id: new ObjectId(),
                code: program.code,
                name: program.name,
                facultyId,
                status: 'Aktif',
                createdAt: now,
                updatedAt: now,
            });
            existing = await programs.findOne({ _id: result.insertedId });
            insertedPrograms += 1;
        }
        if (!existing) {
            throw new Error(`Data program studi ${program.name} gagal disimpan.`);
        }
    }

    return {
        faculties: insertedFaculties,
        studyPrograms: insertedPrograms,
    };
}

export async function validateAcademicProfile(
    db: Db,
    profile: Pick<UserProfileInput, 'borrower_type' | 'faculty' | 'study_program'>,
) {
    const errors: Record<string, string> = {};
    const needsFaculty = Boolean(profile.faculty) ||
        ['mahasiswa', 'dosen'].includes(profile.borrower_type);

    if (!needsFaculty) return errors;

    const faculty = await db
        .collection<FacultyDocument>('faculties')
        .findOne({
            name: profile.faculty,
            status: 'Aktif',
        });
    if (!faculty) {
        errors.faculty = 'Pilih fakultas yang terdaftar dan masih aktif.';
        return errors;
    }

    if (['mahasiswa', 'dosen'].includes(profile.borrower_type)) {
        const studyProgram = await db
            .collection<StudyProgramDocument>('study_programs')
            .findOne({
                name: profile.study_program,
                facultyId: faculty._id.toString(),
                status: 'Aktif',
            });
        if (!studyProgram) {
            errors.study_program =
                'Pilih program studi aktif yang sesuai dengan fakultas.';
        }
    }

    return errors;
}

export async function listActiveAcademicCatalog(db: Db) {
    const faculties = await db
        .collection<FacultyDocument>('faculties')
        .find({ status: 'Aktif' })
        .sort({ name: 1 })
        .toArray();
    const programs = await db
        .collection<StudyProgramDocument>('study_programs')
        .find({
            status: 'Aktif',
            facultyId: {
                $in: faculties.map((faculty) => faculty._id.toString()),
            },
        })
        .sort({ name: 1 })
        .toArray();
    const facultiesById = new Map(
        faculties.map((faculty) => [faculty._id.toString(), faculty.name]),
    );

    return {
        faculties: faculties.map((faculty) => ({
            id: faculty._id.toString(),
            code: faculty.code,
            name: faculty.name,
        })),
        studyPrograms: programs.flatMap((program) => {
            const facultyName = facultiesById.get(program.facultyId);
            return facultyName
                ? [
                      {
                          id: program._id.toString(),
                          code: program.code,
                          name: program.name,
                          facultyId: program.facultyId,
                          facultyName,
                      },
                  ]
                : [];
        }),
    };
}

export function displayFaculty(faculty: FacultyDocument) {
    const sortOrder = faculty.sortOrder;
    return {
        id: faculty._id.toString(),
        code: faculty.code,
        name: faculty.name,
        description: faculty.description ?? '',
        sortOrder:
            typeof sortOrder === 'number' &&
            Number.isSafeInteger(sortOrder) &&
            sortOrder > 0
                ? sortOrder
                : 9999,
        status: faculty.status,
        createdAt: faculty.createdAt.toISOString().slice(0, 10),
    };
}

export function displayStudyProgram(program: StudyProgramDocument) {
    return {
        id: program._id.toString(),
        code: program.code,
        name: program.name,
        facultyId: program.facultyId,
        status: program.status,
        createdAt: program.createdAt.toISOString().slice(0, 10),
    };
}
