import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import AssetManagementBanner from '../../components/dashboard/AssetManagementBanner';
import FallbackImage from '../../components/FallbackImage';
import DashboardMetricCard from '../../components/dashboard/DashboardMetricCard';
import DashboardMetricVisibility from '../../components/dashboard/DashboardMetricVisibility';
import BorrowingRoadmap from '../../components/dashboard/BorrowingRoadmap';
import StatusBadge from '../../components/dashboard/StatusBadge';
import Icon from '../../components/Icon';
import type { IconName } from '../../components/Icon';
import ModalImageGallery from '../../components/ModalImageGallery';
import { Head, usePage } from '../../lib/next-compat';
import {
    managementErrorMessage,
    managementRequest,
} from '../../lib/management-client';

type UserRole = 'admin' | 'pengelola' | 'peminjam';
type DashboardUser = {
    id: string;
    name: string;
    role: UserRole;
};
export type Asset = {
    id: string;
    code: string;
    name: string;
    category: string;
    quantity: number;
    condition: string;
    status: string;
    images?: string[];
    source?: BorrowedAsset['source'];
    location?: BorrowedAsset['locationDetails'] & { id?: string };
};
export type BorrowedAsset = {
    id?: string;
    code?: string;
    name: string;
    quantity: number;
    type?: string;
    image?: string;
    location?: string;
    condition?: string;
    summary?: string;
    images?: string[];
    acquisitionDate?: string;
    price?: number;
    fundingSource?: string;
    source?: {
        kind?: string;
        category?: string;
        code?: string;
        name?: string;
        brand?: string;
        model?: string;
        specification?: string;
        unit?: string;
        floor?: string;
        roomNumber?: string;
        capacity?: number;
        area?: number;
        responsiblePerson?: string;
        facilities?: string[];
        status?: string;
        description?: string;
        images?: string[];
        createdAt?: string;
        updatedAt?: string;
    } | null;
    locationDetails?: {
        id?: string;
        code?: string;
        name?: string;
        type?: string;
        address?: string;
        area?: string;
        responsible?: string;
        phone?: string;
        description?: string;
        images?: string[];
        createdAt?: string;
        updatedAt?: string;
    } | null;
};
export type Borrowing = {
    id: string;
    code: string;
    borrower: string;
    borrowerType: string;
    assets: BorrowedAsset[];
    asset: string;
    assetType?: string;
    quantity: number;
    borrowingCategory?: string;
    activityName?: string;
    purpose: string;
    borrowDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    returnDate: string;
    usageLocation?: string;
    participantCount?: string;
    approvalStatus: string;
    submittedAt: string;
    calendarEnd?: string;
    calendarRedacted?: boolean;
    borrowerImage?: string;
    identity?: string;
    phone?: string;
    email?: string;
    faculty?: string;
    studyProgram?: string;
    position?: string;
    address?: string;
    organization?: string;
    responsiblePerson?: string;
    responsiblePhone?: string;
    documents?: Record<string, string>;
};
type ReturnRequest = {
    id: string;
    code: string;
    borrower: string;
    assets: (BorrowedAsset & { inspectionCondition?: string })[];
    returnDate: string;
    submittedAt: string;
};
type Complaint = {
    id: string;
    code: string;
    reporter: string;
    reporterId?: string;
    assetName: string;
    status: string;
    title: string;
    reportedAt: string;
    history?: {
        status: string;
        action: string;
        note: string;
        actor: string;
        date: string;
    }[];
};
type DashboardData = {
    assets: Asset[];
    borrowings: Borrowing[];
    returns: ReturnRequest[];
    complaints: Complaint[];
};
type DashboardSummary = {
    assets: number;
    items: number;
    rooms: number;
    locations: number;
    users: number;
    organizations: number;
    borrowings: number;
    returns: number;
    complaints: number;
    unreadNotifications: number;
    contactSubmissions?: number;
    articles?: number;
    faqs?: number;
    testimonials?: number;
    subscribers?: number;
};
const requiredSummaryCounts = [
    'assets',
    'items',
    'rooms',
    'locations',
    'users',
    'organizations',
    'borrowings',
    'returns',
    'complaints',
    'unreadNotifications',
] as const;

function isDashboardSummary(value: unknown): value is DashboardSummary {
    if (
        typeof value !== 'object' ||
        value === null ||
        Array.isArray(value)
    ) {
        return false;
    }

    const summary = value as Record<string, unknown>;
    return requiredSummaryCounts.every((key) => {
        const count = summary[key];
        return (
            typeof count === 'number' &&
            Number.isSafeInteger(count) &&
            count >= 0
        );
    });
}

export type Booking = {
    id: string;
    code: string;
    borrower: string;
    borrowerType: string;
    submittedAt: string;
    asset: string;
    assets: BorrowedAsset[];
    assetType: string;
    purpose: string;
    start: string;
    startTime: string;
    end: string;
    borrowEnd: string;
    returnDate: string;
    endTime: string;
    status: string;
    borrowingCategory: string;
    activityName: string;
    usageLocation: string;
    participantCount: string;
    identity: string;
    phone: string;
    email: string;
    faculty: string;
    studyProgram: string;
    position: string;
    address: string;
    organization: string;
    responsiblePerson: string;
    responsiblePhone: string;
    borrowerImage: string;
};
type CalendarCell = { day: number; date: string; outside: boolean };
type Activity = {
    id: string;
    category: 'borrowing' | 'return' | 'complaint';
    title: string;
    detail: string;
    date: string;
    status: string;
    color: string;
    icon: IconName;
    href: string;
};

const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];
const weekdays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const chartColors = ['#F97316', '#FB923C', '#EA580C', '#242424', '#FDBA74', '#C2410C'];
const borrowingStatusOptions = [
    { name: 'Menunggu Persetujuan', color: '#F59E0B' },
    { name: 'Disetujui', color: '#EA580C' },
    { name: 'Tidak Disetujui', color: '#404040' },
    { name: 'Dibatalkan', color: '#9CA3AF' },
    { name: 'Lainnya', color: '#D1D5DB' },
];

function localDateString(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function jakartaDateParts() {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(new Date());
    const getPart = (type: Intl.DateTimeFormatPartTypes) =>
        Number(parts.find((part) => part.type === type)?.value);

    return {
        year: getPart('year'),
        month: getPart('month'),
        day: getPart('day'),
        hour: getPart('hour'),
    };
}

function jakartaToday() {
    const { year, month, day } = jakartaDateParts();
    return new Date(year, month - 1, day);
}

function dateOnly(value?: string) {
    if (!value) return '';
    const candidate = value.slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(candidate) ? candidate : '';
}

function formatDate(value: string) {
    const date = dateOnly(value);
    if (!date) return 'Tanggal tidak tersedia';
    return new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

function greeting(hour: number) {
    if (hour < 11) return 'Selamat pagi';
    if (hour < 15) return 'Selamat siang';
    if (hour < 18) return 'Selamat sore';
    return 'Selamat malam';
}

function displayStatus(status: string) {
    return status || 'Tidak diketahui';
}

export function buildBookings(
    borrowings: Borrowing[],
    catalogAssets: Asset[],
): Booking[] {
    return borrowings.flatMap((borrowing) => {
        if (
            !['Disetujui', 'Menunggu Persetujuan'].includes(
                borrowing.approvalStatus,
            )
        ) {
            return [];
        }
        const start = dateOnly(borrowing.borrowDate);
        const end =
            dateOnly(borrowing.calendarEnd) ||
            dateOnly(borrowing.returnDate) ||
            dateOnly(borrowing.endDate) ||
            start;
        if (!start || !end) return [];
        const selectedAssets =
            borrowing.assets?.length > 0
                ? borrowing.assets
                : [
                      {
                          name: borrowing.asset || 'Aset',
                          quantity: borrowing.quantity || 1,
                      },
                  ];
        const assets = selectedAssets.map((asset) => {
            const currentAsset = borrowing.calendarRedacted
                ? undefined
                : catalogAssets.find(
                      (catalogAsset) => catalogAsset.id === asset.id,
                  );
            return {
                ...asset,
                image:
                    asset.image ||
                    asset.images?.[0] ||
                    currentAsset?.images?.[0] ||
                    currentAsset?.source?.images?.[0] ||
                    currentAsset?.location?.images?.[0] ||
                    '',
                images:
                    asset.images?.length
                        ? asset.images
                        : currentAsset?.images ?? [],
                source: asset.source ?? currentAsset?.source ?? null,
                locationDetails:
                    asset.locationDetails ?? currentAsset?.location ?? null,
                location:
                    asset.location ||
                    currentAsset?.location?.name ||
                    '',
            };
        });
        return [
            {
                id: borrowing.id,
                code: borrowing.code,
                borrower: borrowing.borrower,
                borrowerType: borrowing.borrowerType || '',
                submittedAt: borrowing.submittedAt,
                asset:
                    assets.length > 1
                        ? `${assets[0].name} +${assets.length - 1}`
                        : assets[0].name,
                assets,
                assetType: borrowing.assetType || assets[0].type || 'Barang',
                purpose: borrowing.purpose,
                start,
                startTime: borrowing.startTime,
                end,
                borrowEnd: dateOnly(borrowing.endDate) || end,
                returnDate: dateOnly(borrowing.returnDate) || end,
                endTime: borrowing.endTime,
                status: borrowing.approvalStatus,
                borrowingCategory: borrowing.borrowingCategory || '',
                activityName: borrowing.activityName || '',
                usageLocation: borrowing.usageLocation || '',
                participantCount: borrowing.participantCount || '',
                identity: borrowing.identity ?? '',
                phone: borrowing.phone ?? '',
                email: borrowing.email ?? '',
                faculty: borrowing.faculty ?? '',
                studyProgram: borrowing.studyProgram ?? '',
                position: borrowing.position ?? '',
                address: borrowing.address ?? '',
                organization: borrowing.organization ?? '',
                responsiblePerson: borrowing.responsiblePerson ?? '',
                responsiblePhone: borrowing.responsiblePhone ?? '',
                borrowerImage:
                    borrowing.borrowerImage ??
                    borrowing.documents?.photo ??
                    '',
            },
        ];
    });
}

function getCalendarCells(year: number, month: number): CalendarCell[] {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: CalendarCell[] = [];
    for (let index = 0; index < firstWeekday; index += 1) {
        cells.push({ day: 0, date: '', outside: true });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
        cells.push({
            day,
            date: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
            outside: false,
        });
    }
    while (cells.length % 7 !== 0) {
        cells.push({ day: 0, date: '', outside: true });
    }
    return cells;
}

function bookingColor(status: string) {
    return status === 'Disetujui' ? '#EA580C' : '#F59E0B';
}

function getBorrowingAssetDetails(asset: BorrowedAsset) {
    const details: [string, string][] = [];
    const add = (label: string, value: string | number | undefined) => {
        if (value !== undefined && String(value).trim()) {
            details.push([label, String(value)]);
        }
    };

    add('Kode sumber', asset.source?.code);
    add('Nama sumber', asset.source?.name);
    add('Jenis sumber', asset.source?.kind || asset.source?.category);
    add('Merek', asset.source?.brand);
    add('Model', asset.source?.model);
    add('Spesifikasi', asset.source?.specification);
    add('Satuan', asset.source?.unit);
    add('Lantai', asset.source?.floor);
    add('Nomor ruangan', asset.source?.roomNumber);
    add('Kapasitas', asset.source?.capacity);
    add('Luas sumber', asset.source?.area);
    add('Penanggung jawab sumber', asset.source?.responsiblePerson);
    add('Fasilitas', asset.source?.facilities?.join(', '));
    add('Status sumber', asset.source?.status);
    add('Keterangan sumber', asset.source?.description);
    add('Dibuat', asset.source?.createdAt);
    add('Diperbarui', asset.source?.updatedAt);
    add('Tanggal perolehan aset', asset.acquisitionDate);
    add(
        'Harga perolehan',
        asset.price === undefined
            ? undefined
            : new Intl.NumberFormat('id-ID', {
                  style: 'currency',
                  currency: 'IDR',
                  maximumFractionDigits: 0,
              }).format(asset.price),
    );
    add('Sumber dana', asset.fundingSource);
    add('Kode lokasi', asset.locationDetails?.code);
    add('Nama lokasi', asset.locationDetails?.name);
    add('Jenis lokasi', asset.locationDetails?.type);
    add('Alamat lokasi', asset.locationDetails?.address);
    add('Luas lokasi', asset.locationDetails?.area);
    add('Penanggung jawab lokasi', asset.locationDetails?.responsible);
    add('Telepon lokasi', asset.locationDetails?.phone);
    add('Keterangan lokasi', asset.locationDetails?.description);
    add('Dibuat', asset.locationDetails?.createdAt);
    add('Diperbarui', asset.locationDetails?.updatedAt);

    return details;
}

export function BookingCalendar({ bookings }: { bookings: Booking[] }) {
    const [currentDate, setCurrentDate] = useState(() => jakartaToday());
    const [today] = useState(() => localDateString(currentDate));
    const [selectedDate, setSelectedDate] = useState(today);
    const [selectedBookingId, setSelectedBookingId] = useState('');
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const cells = useMemo(() => getCalendarCells(year, month), [year, month]);
    const monthlyBookings = bookings.filter((booking) => {
        const monthStart = `${year}-${String(month + 1).padStart(2, '0')}-01`;
        const monthEnd = localDateString(new Date(year, month + 1, 0));
        return booking.start <= monthEnd && booking.end >= monthStart;
    });
    const selectedBookings = bookings.filter(
        (booking) =>
            selectedDate >= booking.start && selectedDate <= booking.end,
    );
    const selectedBooking =
        selectedBookings.find((booking) => booking.id === selectedBookingId) ??
        selectedBookings[0] ??
        null;
    const selectedBookingIndex = Math.max(
        0,
        selectedBookings.findIndex(
            (booking) => booking.id === selectedBooking?.id,
        ),
    );

    useEffect(() => {
        if (!isDetailOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsDetailOpen(false);
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isDetailOpen]);

    function changeMonth(amount: number) {
        setCurrentDate(new Date(year, month + amount, 1));
    }

    function changeYear(amount: number) {
        setCurrentDate(new Date(year + amount, month, 1));
    }

    function selectDate(date: string) {
        setSelectedDate(date);
        const firstBooking = bookings.find(
            (booking) => date >= booking.start && date <= booking.end,
        );
        setSelectedBookingId(firstBooking?.id ?? '');
    }

    function selectBooking(booking: Booking, date: string) {
        setSelectedDate(date);
        setSelectedBookingId(booking.id);
        setIsDetailOpen(true);
    }

    function goToToday() {
        const now = jakartaToday();
        const date = localDateString(now);
        setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1));
        selectDate(date);
    }

    return (
        <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-orange-200/80 bg-surface-warm p-4 shadow-[0_12px_45px_rgba(194,65,12,0.07)] sm:p-6">
            <div className="pointer-events-none absolute -top-32 -right-32 -z-10 size-80 rounded-full bg-orange-200/50 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 -left-32 -z-10 size-80 rounded-full bg-white/80 blur-3xl" />
            <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                    <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-3 py-1.5 text-[9px] font-semibold uppercase tracking-widest text-orange-800">
                        <span className="size-2 rounded-full bg-orange-500" />
                        Jadwal Peminjaman
                    </span>
                    <h2 className="mt-3 text-xl font-bold tracking-tight text-[#171717] sm:text-2xl">
                        Kalender Peminjaman <span className="text-orange-600">Aset</span>
                    </h2>
                    <p className="mt-1 max-w-xl text-xs leading-5 text-gray-600">
                        Pilih tanggal untuk melihat pengajuan yang disetujui atau
                        masih menunggu persetujuan. Klik nama aset untuk membuka
                        detail lengkap.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="rounded-xl border border-orange-200 bg-white px-3 py-2">
                        <p className="text-[9px] text-gray-400">
                            Jadwal bulan ini
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-[#171717]">
                            {monthlyBookings.length} peminjaman
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={goToToday}
                        className="rounded-xl bg-charcoal-900 px-4 py-3 text-[10px] font-semibold text-white transition hover:bg-orange-600"
                    >
                        Hari ini
                    </button>
                </div>
            </div>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
                <div className="min-w-0 overflow-hidden rounded-[1.75rem] border border-orange-200/80 bg-white shadow-[0_12px_45px_rgba(194,65,12,0.07)]">
                    <div className="relative overflow-hidden bg-charcoal-900 px-5 py-6 text-white sm:px-7">
                        <div className="pointer-events-none absolute -top-24 -right-10 size-64 rounded-full bg-orange-500/20 blur-3xl" />
                        <div className="pointer-events-none absolute right-1/3 -bottom-20 size-40 rounded-full bg-orange-500/10 blur-2xl" />
                        <div className="relative flex flex-wrap items-center justify-between gap-5">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="size-2 rounded-full bg-[#F97316]" />
                                    <p className="text-[9px] font-semibold tracking-[0.2em] text-orange-300 uppercase">
                                        Calendar Overview
                                    </p>
                                </div>
                                <h3 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                                    {monthNames[month]}{' '}
                                    <span className="text-orange-400">
                                        {year}
                                    </span>
                                </h3>
                                <p className="mt-1.5 text-xs text-gray-400">
                                    {monthlyBookings.length} jadwal tercatat
                                    pada bulan ini
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => changeYear(-1)}
                                    aria-label="Tahun sebelumnya"
                                    className="flex size-9 items-center justify-center rounded-xl border border-white/15 text-gray-300 transition hover:border-orange-400 hover:bg-orange-500 hover:text-white"
                                >
                                    «
                                </button>
                                <button
                                    type="button"
                                    onClick={() => changeMonth(-1)}
                                    aria-label="Bulan sebelumnya"
                                    className="flex size-9 items-center justify-center rounded-xl border border-white/15 text-lg text-gray-300 transition hover:border-orange-400 hover:bg-orange-500 hover:text-white"
                                >
                                    ‹
                                </button>
                                <button
                                    type="button"
                                    onClick={() => changeMonth(1)}
                                    aria-label="Bulan berikutnya"
                                    className="flex size-9 items-center justify-center rounded-xl border border-white/15 text-lg text-gray-300 transition hover:border-orange-400 hover:bg-orange-500 hover:text-white"
                                >
                                    ›
                                </button>
                                <button
                                    type="button"
                                    onClick={() => changeYear(1)}
                                    aria-label="Tahun berikutnya"
                                    className="flex size-9 items-center justify-center rounded-xl border border-white/15 text-gray-300 transition hover:border-orange-400 hover:bg-orange-500 hover:text-white"
                                >
                                    »
                                </button>
                                <button
                                    type="button"
                                    onClick={goToToday}
                                    className="ml-1 rounded-xl bg-[#F97316] px-4 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#EA580C]"
                                >
                                    Hari ini
                                </button>
                            </div>
                        </div>
                    </div>
                    <div className="p-3 sm:p-6">
                    <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl bg-[#FFF7ED] px-4 py-3">
                        <span className="inline-flex items-center gap-2">
                            <span className="size-3 rounded-full bg-[#F97316]" />
                            <span className="text-[10px] font-medium text-gray-700">
                                Tanggal dipilih
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-2">
                            <span className="size-3 rounded-full border-2 border-[#EA580C] bg-white" />
                            <span className="text-[10px] font-medium text-gray-700">
                                Hari ini
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-2">
                            <span className="size-3 rounded-sm bg-[#C2410C]" />
                            <span className="text-[10px] font-medium text-gray-700">
                                Ada peminjaman
                            </span>
                        </span>
                    </div>
                    <div className="grid grid-cols-7 border-b border-orange-100 pb-3">
                        {weekdays.map((day, index) => (
                            <div
                                key={day}
                                className={`text-center text-[10px] font-bold sm:text-xs ${
                                    index === 0 || index === 6
                                        ? 'text-[#EA580C]'
                                        : 'text-gray-500'
                                }`}
                            >
                                {day}
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7">
                        {cells.map((cell, index) => {
                            const dayBookings = cell.date
                                ? bookings.filter(
                                      (booking) =>
                                          cell.date >= booking.start &&
                                          cell.date <= booking.end,
                                  )
                                : [];
                            const isToday = cell.date === today;
                            const isSelected = cell.date === selectedDate;
                            return (
                                <div
                                    key={cell.date || `empty-${index}`}
                                    className={`group relative min-h-[88px] border-r border-b border-orange-100/70 p-1.5 text-left transition duration-200 sm:min-h-[118px] sm:p-2 ${
                                        cell.outside
                                            ? 'cursor-default bg-gray-50/40'
                                            : 'cursor-pointer hover:bg-orange-50/60'
                                    } ${isSelected ? 'z-10 bg-orange-50 ring-2 ring-inset ring-[#F97316]' : ''}`}
                                >
                                    <button
                                        type="button"
                                        disabled={cell.outside}
                                        onClick={() => selectDate(cell.date)}
                                        aria-label={
                                            cell.date
                                                ? `${cell.day} ${monthNames[month]} ${year}, ${dayBookings.length} jadwal`
                                                : undefined
                                        }
                                        aria-pressed={isSelected}
                                        className="absolute inset-0 z-0 h-full w-full rounded-none"
                                    >
                                        <span
                                            className={`absolute left-1 top-1 flex size-7 items-center justify-center rounded-full text-[10px] font-bold transition sm:left-2 sm:top-2 sm:size-8 sm:text-sm ${
                                                isSelected
                                                    ? 'bg-[#F97316] text-white shadow-md shadow-orange-200'
                                                    : isToday
                                                      ? 'border-2 border-[#EA580C] bg-white text-[#C2410C]'
                                                      : index % 7 === 0 ||
                                                          index % 7 === 6
                                                        ? 'text-[#C2410C] group-hover:bg-orange-100'
                                                        : 'text-gray-700 group-hover:bg-orange-100'
                                            }`}
                                        >
                                            {cell.day || ''}
                                        </span>
                                    </button>
                                    {isToday && (
                                        <span className="absolute top-2 right-1 z-10 hidden rounded-full bg-orange-100 px-1.5 py-0.5 text-[9px] font-bold text-[#C2410C] sm:inline">
                                            TODAY
                                        </span>
                                    )}
                                    <div className="pointer-events-none relative z-10 mt-10 hidden space-y-1.5 sm:mt-12 md:block">
                                        {dayBookings.slice(0, 1).map((booking) => (
                                            <button
                                                key={booking.id}
                                                type="button"
                                                tabIndex={cell.outside ? -1 : 0}
                                                title={`${booking.asset} — ${booking.borrower}`}
                                                onClick={() =>
                                                    selectBooking(
                                                        booking,
                                                        cell.date,
                                                    )
                                                }
                                                aria-label={`Peminjaman ${booking.code}, ${booking.asset}, oleh ${booking.borrower}`}
                                                aria-pressed={
                                                    selectedBooking?.id ===
                                                        booking.id &&
                                                    selectedDate === cell.date
                                                }
                                                className={`pointer-events-auto flex w-full min-w-0 items-center gap-1.5 truncate rounded-md border px-1.5 py-1 text-left text-[9px] font-semibold transition sm:px-2 sm:text-[10px] ${
                                                    selectedBooking?.id ===
                                                        booking.id &&
                                                    selectedDate === cell.date
                                                        ? 'ring-1 ring-orange-600'
                                                        : 'hover:ring-1 hover:ring-orange-300'
                                                }`}
                                                style={{
                                                    backgroundColor:
                                                        booking.status ===
                                                        'Disetujui'
                                                            ? '#FFF0E5'
                                                            : '#FEF3C7',
                                                    borderColor:
                                                        booking.status ===
                                                        'Disetujui'
                                                            ? '#FED7AA'
                                                            : '#FDE68A',
                                                    color: bookingColor(
                                                        booking.status,
                                                    ),
                                                }}
                                            >
                                                <span
                                                    className="size-1.5 shrink-0 rounded-full"
                                                    style={{
                                                        backgroundColor:
                                                            bookingColor(
                                                                booking.status,
                                                            ),
                                                    }}
                                                />
                                                <span className="block truncate text-[9px] leading-tight font-bold sm:text-[10px]">
                                                    {booking.asset}
                                                </span>
                                            </button>
                                        ))}
                                        {dayBookings.length > 1 && (
                                            <span className="block px-1 text-[9px] font-medium text-neutral-500">
                                                +{dayBookings.length - 1} lainnya
                                            </span>
                                        )}
                                    </div>
                                    {dayBookings.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                selectBooking(
                                                    dayBookings[0],
                                                    cell.date,
                                                )
                                            }
                                            aria-label={`Lihat ${dayBookings.length} peminjaman tanggal ${cell.day} ${monthNames[month]}; buka detail pertama`}
                                            title={`${dayBookings.length} peminjaman`}
                                            className="absolute right-1 bottom-1 z-10 inline-flex h-5 min-w-7 items-center justify-center gap-0.5 rounded-md border px-1 text-[8px] font-bold md:hidden"
                                            style={{
                                                backgroundColor:
                                                    dayBookings[0].status ===
                                                    'Disetujui'
                                                        ? '#FFF0E5'
                                                        : '#FEF3C7',
                                                borderColor:
                                                    dayBookings[0].status ===
                                                    'Disetujui'
                                                        ? '#FED7AA'
                                                        : '#FDE68A',
                                                color: bookingColor(
                                                    dayBookings[0].status,
                                                ),
                                            }}
                                        >
                                            <Icon name="package" size={10} />
                                            <span>+{dayBookings.length}</span>
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-4 border-t border-orange-100 pt-4">
                        {[
                            { label: 'Disetujui', color: '#EA580C' },
                            { label: 'Menunggu persetujuan', color: '#F59E0B' },
                        ].map((item) => (
                            <span
                                key={item.label}
                                className="inline-flex items-center gap-2 text-[10px] text-gray-600"
                            >
                                <span
                                    className="size-2.5 rounded-full"
                                    style={{ backgroundColor: item.color }}
                                />
                                {item.label}
                            </span>
                        ))}
                    </div>
                    </div>
                </div>

                <aside className="flex min-w-0 flex-col rounded-[1.5rem] border border-orange-200/80 bg-white p-4 shadow-[0_12px_45px_rgba(194,65,12,0.05)] sm:p-5">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-orange-700">
                        Peminjaman tanggal terpilih
                    </span>
                    <h3 className="mt-2 text-lg font-semibold text-[#171717]">
                        {formatDate(selectedDate)}
                    </h3>
                    <p className="mt-1 text-[10px] text-gray-500">
                        {selectedBookings.length} jadwal pada tanggal ini
                    </p>
                    {selectedBookings.length > 1 && (
                        <div className="mt-3 flex items-center justify-between">
                            <span className="text-[10px] text-neutral-500">
                                {selectedBookingIndex + 1} dari{' '}
                                {selectedBookings.length}
                            </span>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setSelectedBookingId(
                                            selectedBookings[
                                                (selectedBookingIndex -
                                                    1 +
                                                    selectedBookings.length) %
                                                    selectedBookings.length
                                            ].id,
                                        )
                                    }
                                    aria-label="Peminjaman sebelumnya"
                                    className="flex size-8 items-center justify-center rounded-lg border border-orange-100 text-neutral-600 transition hover:bg-orange-50"
                                >
                                    <Icon name="chevron-left" size={16} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setSelectedBookingId(
                                            selectedBookings[
                                                (selectedBookingIndex + 1) %
                                                    selectedBookings.length
                                            ].id,
                                        )
                                    }
                                    aria-label="Peminjaman berikutnya"
                                    className="flex size-8 items-center justify-center rounded-lg border border-orange-100 text-neutral-600 transition hover:bg-orange-50"
                                >
                                    <Icon name="chevron-right" size={16} />
                                </button>
                            </div>
                        </div>
                    )}
                    <div className="my-4 h-px bg-orange-100" />
                    {selectedBookings.length ? (
                        <div className="space-y-2">
                            {selectedBookings
                                .slice(
                                    selectedBookingIndex,
                                    selectedBookingIndex + 1,
                                )
                                .map((booking) => (
                                    <button
                                        key={booking.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedBookingId(booking.id);
                                            setIsDetailOpen(true);
                                        }}
                                        aria-pressed={
                                            selectedBooking?.id === booking.id
                                        }
                                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                                            selectedBooking?.id === booking.id
                                                ? 'border-orange-400 bg-orange-50'
                                                : 'border-orange-100 bg-white hover:border-orange-300 hover:bg-orange-50/60'
                                        }`}
                                    >
                                        <FallbackImage
                                            src={booking.assets[0]?.image}
                                            fallback="asset"
                                            alt=""
                                            className="size-12 shrink-0 rounded-lg object-cover"
                                        />
                                        <span className="min-w-0">
                                            <span className="block truncate text-xs font-semibold text-neutral-900">
                                                {booking.asset}
                                            </span>
                                            <span className="mt-1 block truncate text-[10px] text-neutral-500">
                                                {booking.borrower} ·{' '}
                                                {booking.code}
                                            </span>
                                        </span>
                                        <StatusBadge
                                            status={booking.status}
                                            iconOnlyOnMobile
                                            className="shrink-0 rounded-full px-2 py-1 text-[9px]"
                                        >
                                            {displayStatus(booking.status)}
                                        </StatusBadge>
                                    </button>
                                ))}
                        </div>
                    ) : (
                        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-orange-200 bg-[#FFFAF5] px-5 py-10 text-center">
                            <Icon
                                name="calendar"
                                size={22}
                                className="text-orange-500"
                            />
                            <h4 className="mt-3 text-xs font-semibold text-neutral-800">
                                Tidak ada peminjaman
                            </h4>
                            <p className="mt-2 max-w-52 text-[10px] leading-5 text-neutral-500">
                                Pilih tanggal lain untuk melihat jadwal yang
                                tercatat.
                            </p>
                        </div>
                    )}
                </aside>
            </div>
            {selectedBooking &&
                isDetailOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Detail peminjaman ${selectedBooking.code}`}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setIsDetailOpen(false);
                        }
                    }}
                >
                    <article className="mobile-standard-detail-dialog max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-2xl border border-white/10 bg-white p-4 shadow-2xl sm:p-6">
                                    <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-orange-100 pb-4">
                                        <div className="min-w-0">
                                            <p className="text-[9px] font-bold uppercase tracking-widest text-orange-700">
                                                Detail peminjaman
                                            </p>
                                            <h2 className="mt-1 text-lg font-bold text-neutral-950">
                                                {selectedBooking.asset}
                                            </h2>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                {formatDate(selectedBooking.start)} ·{' '}
                                                {selectedBooking.code}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <StatusBadge
                                                status={selectedBooking.status}
                                                className="rounded-full px-3 py-1.5 text-[10px]"
                                            >
                                                {displayStatus(selectedBooking.status)}
                                            </StatusBadge>
                                            <button
                                                type="button"
                                                onClick={() => setIsDetailOpen(false)}
                                                aria-label="Tutup detail peminjaman"
                                            >
                                                <Icon name="close" size={17} />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="text-[9px] font-semibold uppercase tracking-wider text-neutral-400">
                                                Peminjam
                                            </p>
                                            <div className="mt-2 flex items-center gap-3">
                                                <FallbackImage
                                                    src={selectedBooking.borrowerImage}
                                                    fallback="profile"
                                                    alt={`Foto ${selectedBooking.borrower}`}
                                                    className="size-12 rounded-full object-cover"
                                                />
                                                <div>
                                                    <p className="text-sm font-semibold text-neutral-900">
                                                        {selectedBooking.borrower}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-neutral-500">
                                                        {selectedBooking.borrowerType}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="shrink-0 rounded-full bg-orange-50 px-3 py-1.5 text-[10px] font-semibold text-orange-800">
                                                {selectedBooking.code}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="grid gap-4 lg:grid-cols-2">
                                    <div className="min-w-0">
                                    <div className="mt-3 grid grid-cols-1 gap-2">
                                        {selectedBooking.assets.map(
                                            (asset, index) => {
                                                const sourceImages =
                                                    Array.from(
                                                        new Set([
                                                            ...(asset.images ??
                                                                []),
                                                            ...(asset.source
                                                                ?.images ??
                                                                []),
                                                            ...(asset.image
                                                                ? [asset.image]
                                                                : []),
                                                        ]),
                                                    );
                                                const locationImages =
                                                    asset.locationDetails
                                                        ?.images ?? [];
                                                const detailRows =
                                                    getBorrowingAssetDetails(
                                                        asset,
                                                    );

                                                return (
                                                <div
                                                    key={
                                                        asset.id ??
                                                        `${asset.name}-${index}`
                                                    }
                                                    className="rounded-lg border border-neutral-100 bg-neutral-50 p-2"
                                                >
                                                    <div className="flex gap-2">
                                                        <FallbackImage
                                                            src={asset.image}
                                                            fallback="asset"
                                                            alt={`Foto ${asset.name}`}
                                                            loading="lazy"
                                                            className="size-14 shrink-0 rounded-lg object-cover"
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="text-[9px] font-semibold uppercase tracking-wider text-neutral-400">
                                                                {asset.type ||
                                                                    selectedBooking.assetType}
                                                            </p>
                                                            <p className="mt-0.5 break-words text-[11px] font-semibold text-neutral-900">
                                                                {asset.name}
                                                            </p>
                                                            <p className="mt-0.5 text-[9px] text-neutral-500">
                                                                {asset.code
                                                                    ? `${asset.code} · `
                                                                    : ''}
                                                                Jumlah:{' '}
                                                                {asset.quantity}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="mt-2 space-y-1 border-t border-neutral-200 pt-2 text-[9px] leading-4 text-neutral-600">
                                                        <p>
                                                            Lokasi aset:{' '}
                                                            {asset.location ||
                                                                'Tidak tersedia'}
                                                        </p>
                                                        {asset.condition && (
                                                            <div>
                                                                <span className="mr-1">
                                                                    Kondisi:
                                                                </span>
                                                                <StatusBadge
                                                                    status={asset.condition}
                                                                />
                                                            </div>
                                                        )}
                                                        {asset.summary && (
                                                            <p className="break-words">
                                                                Detail:{' '}
                                                                {asset.summary}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                                                        <ModalImageGallery
                                                            key={`${asset.id ?? asset.name}-source`}
                                                            images={sourceImages}
                                                            label={`Foto ${(asset.type || selectedBooking.assetType).toLowerCase()}`}
                                                            altText={asset.name}
                                                        />
                                                        <ModalImageGallery
                                                            key={`${asset.id ?? asset.name}-location`}
                                                            images={locationImages}
                                                            label="Foto lokasi"
                                                            altText={`Foto lokasi ${asset.locationDetails?.name || asset.location}`}
                                                        />
                                                    </div>
                                                    {detailRows.length > 0 && (
                                                        <dl className="mt-3 grid gap-x-4 gap-y-2 border-t border-neutral-200 pt-3 md:grid-cols-2">
                                                            {detailRows.map(
                                                                (
                                                                    [
                                                                        label,
                                                                        value,
                                                                    ],
                                                                    index,
                                                                ) => (
                                                                    <div
                                                                        key={
                                                                            `${label}-${index}`
                                                                        }
                                                                        className="min-w-0"
                                                                    >
                                                                        <dt className="text-[9px] text-neutral-400">
                                                                            {
                                                                                label
                                                                            }
                                                                        </dt>
                                                                        <dd className="mt-0.5 break-words text-[10px] font-medium text-neutral-800">
                                                                            {
                                                                                value
                                                                            }
                                                                        </dd>
                                                                    </div>
                                                                ),
                                                            )}
                                                        </dl>
                                                    )}
                                                </div>
                                                );
                                            },
                                        )}
                                    </div>
                                    </div>

                                    <div className="min-w-0">
                                    <BorrowingRoadmap
                                        status={selectedBooking.status}
                                        submittedAt={selectedBooking.submittedAt}
                                        start={selectedBooking.start}
                                        startTime={selectedBooking.startTime}
                                        returnDate={selectedBooking.returnDate}
                                        end={selectedBooking.end}
                                        endTime={selectedBooking.endTime}
                                    />
                                    <dl className="mt-3 grid grid-cols-1 gap-x-3 gap-y-2 border-t border-neutral-100 pt-3 text-[9px] md:grid-cols-2">
                                        <div>
                                            <dt className="text-neutral-400">
                                                Jenis peminjaman
                                            </dt>
                                            <dd className="mt-0.5 font-medium text-neutral-800">
                                                {selectedBooking.assetType}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-neutral-400">
                                                Status
                                            </dt>
                                            <dd className="mt-0.5 font-medium text-neutral-800">
                                                {displayStatus(
                                                    selectedBooking.status,
                                                )}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-neutral-400">
                                                Jadwal
                                            </dt>
                                            <dd className="mt-0.5 leading-4 font-medium text-neutral-800">
                                                {formatDate(
                                                    selectedBooking.start,
                                                )}{' '}
                                                {selectedBooking.startTime ||
                                                    '--:--'}{' '}
                                                –{' '}
                                                {formatDate(
                                                    selectedBooking.borrowEnd,
                                                )}{' '}
                                                {selectedBooking.endTime ||
                                                    '--:--'}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-neutral-400">
                                                Batas pengembalian
                                            </dt>
                                            <dd className="mt-0.5 font-medium text-neutral-800">
                                                {formatDate(
                                                    selectedBooking.returnDate,
                                                )}
                                            </dd>
                                        </div>
                                        {selectedBooking.usageLocation && (
                                            <div className="md:col-span-2">
                                                <dt className="text-neutral-400">
                                                    Lokasi penggunaan
                                                </dt>
                                                <dd className="mt-0.5 font-medium text-neutral-800">
                                                    {
                                                        selectedBooking.usageLocation
                                                    }
                                                </dd>
                                            </div>
                                        )}
                                        {selectedBooking.activityName && (
                                            <div className="md:col-span-2">
                                                <dt className="text-neutral-400">
                                                    Kegiatan
                                                </dt>
                                                <dd className="mt-0.5 font-medium text-neutral-800">
                                                    {
                                                        selectedBooking.activityName
                                                    }
                                                </dd>
                                            </div>
                                        )}
                                        {selectedBooking.participantCount && (
                                            <div>
                                                <dt className="text-neutral-400">
                                                    Jumlah peserta
                                                </dt>
                                                <dd className="mt-0.5 font-medium text-neutral-800">
                                                    {
                                                        selectedBooking.participantCount
                                                    }
                                                </dd>
                                            </div>
                                        )}
                                        {selectedBooking.borrowingCategory && (
                                            <div>
                                                <dt className="text-neutral-400">
                                                    Kategori
                                                </dt>
                                                <dd className="mt-0.5 font-medium text-neutral-800">
                                                    {
                                                        selectedBooking.borrowingCategory
                                                    }
                                                </dd>
                                            </div>
                                        )}
                                    </dl>
                                    <div className="mt-4 rounded-xl border border-orange-100 bg-[#FFF7ED] p-4">
                                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-orange-800">
                                            Informasi peminjam
                                        </h4>
                                        <dl className="mt-3 grid gap-3 text-[10px] md:grid-cols-2">
                                            {[
                                                ['NIM / NIP / NIK', selectedBooking.identity],
                                                ['Nomor telepon', selectedBooking.phone],
                                                ['Email', selectedBooking.email],
                                                ['Fakultas / instansi', selectedBooking.faculty],
                                                ['Program studi', selectedBooking.studyProgram],
                                                ['Jabatan', selectedBooking.position],
                                                ['Organisasi', selectedBooking.organization],
                                                ['Penanggung jawab', selectedBooking.responsiblePerson],
                                                ['Telepon penanggung jawab', selectedBooking.responsiblePhone],
                                                ['Alamat', selectedBooking.address],
                                            ]
                                                .filter(([, value]) => value)
                                                .map(([label, value]) => (
                                                    <div key={label} className="min-w-0">
                                                        <dt className="text-neutral-500">
                                                            {label}
                                                        </dt>
                                                        <dd className="mt-0.5 break-words font-medium text-neutral-900">
                                                            {value}
                                                        </dd>
                                                    </div>
                                                ))}
                                        </dl>
                                    </div>
                                    {selectedBooking.purpose && (
                                        <div className="mt-3 border-t border-neutral-100 pt-3 text-[9px] leading-4 text-neutral-600">
                                            <p className="font-semibold text-neutral-500">
                                                Tujuan
                                            </p>
                                            <p className="mt-1 break-words">
                                                {selectedBooking.purpose}
                                            </p>
                                        </div>
                                    )}
                                    </div>
                                    </div>
                    </article>
                </div>,
                document.body,
            )}
        </section>
    );
}

function BorrowingChart({ borrowings }: { borrowings: Borrowing[] }) {
    const [period, setPeriod] = useState<'mingguan' | 'bulanan'>('bulanan');
    const now = jakartaToday();
    const data = useMemo(() => {
        if (period === 'mingguan') {
            return Array.from({ length: 7 }, (_, index) => {
                const date = new Date(
                    now.getFullYear(),
                    now.getMonth(),
                    now.getDate() - 6 + index,
                );
                const key = localDateString(date);
                return {
                    label: date.toLocaleDateString('id-ID', {
                        weekday: 'short',
                    }),
                    value: borrowings.filter(
                        (booking) => dateOnly(booking.submittedAt) === key,
                    ).length,
                };
            });
        }
        return Array.from({ length: 6 }, (_, index) => {
            const date = new Date(
                now.getFullYear(),
                now.getMonth() - 5 + index,
                1,
            );
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            return {
                label: date.toLocaleDateString('id-ID', { month: 'short' }),
                value: borrowings.filter((booking) =>
                    dateOnly(booking.submittedAt).startsWith(monthKey),
                ).length,
            };
        });
    }, [borrowings, period, now.getDate(), now.getMonth(), now.getFullYear()]);
    const maxValue = Math.max(1, ...data.map((item) => item.value));
    const total = data.reduce((sum, item) => sum + item.value, 0);

    return (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <span className="text-[9px] font-semibold uppercase tracking-widest text-neutral-400">
                        Analitik Peminjaman
                    </span>
                    <h2 className="mt-2 text-sm font-semibold text-neutral-900">
                        Tren Pengajuan Peminjaman
                    </h2>
                    <p className="mt-1 text-[10px] text-neutral-400">
                        Jumlah pengajuan berdasarkan waktu pengiriman.
                    </p>
                </div>
                <div className="flex rounded-lg bg-neutral-100 p-1">
                    {(['mingguan', 'bulanan'] as const).map((value) => (
                        <button
                            key={value}
                            type="button"
                            onClick={() => setPeriod(value)}
                            className={`rounded-md px-3 py-1.5 text-[10px] font-semibold capitalize transition ${
                                period === value
                                    ? 'bg-white text-neutral-950 shadow-sm'
                                    : 'text-neutral-500 hover:text-neutral-900'
                            }`}
                        >
                            {value}
                        </button>
                    ))}
                </div>
            </div>
            <div className="mt-6 flex items-end justify-between">
                <div>
                    <p className="text-[10px] text-neutral-400">
                        Pengajuan pada periode
                    </p>
                    <p className="mt-1 text-3xl font-bold tracking-tight text-neutral-950">
                        {total}
                    </p>
                </div>
                <span className="text-[10px] text-neutral-400">
                    Data transaksi aktual
                </span>
            </div>
            <div className="mt-6 flex h-48 items-end justify-between gap-3 border-b border-neutral-100 pb-2">
                {data.map((item, index) => (
                    <div
                        key={`${period}-${item.label}`}
                        className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                    >
                        <span className="text-[9px] font-semibold text-neutral-500">
                            {item.value}
                        </span>
                        <div className="flex h-full w-full items-end">
                            <div
                                className="w-full rounded-t-lg transition-all duration-500 hover:opacity-75"
                                style={{
                                    height: `${(item.value / maxValue) * 100}%`,
                                    minHeight: item.value ? '8px' : '0',
                                    backgroundColor:
                                        chartColors[index % chartColors.length],
                                }}
                                title={`${item.value} pengajuan`}
                            />
                        </div>
                        <span className="text-[9px] font-medium text-neutral-400">
                            {item.label}
                        </span>
                    </div>
                ))}
            </div>
        </section>
    );
}

function BorrowingStatusChart({
    borrowings,
    scopeLabel,
}: {
    borrowings: Borrowing[];
    scopeLabel: string;
}) {
    const distribution = useMemo(() => {
        const counts = new Map<string, number>();
        for (const borrowing of borrowings) {
            const knownStatus = borrowingStatusOptions.some(
                (status) => status.name === borrowing.approvalStatus,
            );
            const status = knownStatus
                ? borrowing.approvalStatus
                : 'Lainnya';
            counts.set(status, (counts.get(status) ?? 0) + 1);
        }
        return borrowingStatusOptions.map((status) => ({
            ...status,
            total: counts.get(status.name) ?? 0,
        }));
    }, [borrowings]);
    const total = distribution.reduce((sum, item) => sum + item.total, 0);
    let start = 0;
    const gradient = total
        ? distribution
              .filter((item) => item.total > 0)
              .map((item) => {
                  const end = start + (item.total / total) * 100;
                  const section = `${item.color} ${start}% ${end}%`;
                  start = end;
                  return section;
              })
              .join(', ')
        : '#E5E7EB 0% 100%';

    return (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
            <span className="text-[9px] font-semibold uppercase tracking-widest text-neutral-400">
                Status Peminjaman
            </span>
            <h2 className="mt-2 text-sm font-semibold text-neutral-900">
                Komposisi Status Pengajuan
            </h2>
            <p className="mt-1 text-[10px] text-neutral-400">
                Distribusi status peminjaman {scopeLabel}.
            </p>
            <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
                <div
                    className="relative flex size-40 shrink-0 items-center justify-center rounded-full"
                    style={{ background: `conic-gradient(${gradient})` }}
                    aria-label={`${total} pengajuan peminjaman`}
                >
                    <div className="flex size-28 flex-col items-center justify-center rounded-full bg-white">
                        <span className="text-3xl font-bold text-neutral-950">
                            {total}
                        </span>
                        <span className="text-[9px] text-neutral-400">
                            Total pengajuan
                        </span>
                    </div>
                </div>
                <div className="w-full flex-1 space-y-3">
                    {distribution.map((item) => {
                        const percentage =
                            total > 0
                                ? Math.round((item.total / total) * 100)
                                : 0;
                        return (
                            <div key={item.name}>
                                <span className="mb-1.5 flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-2 text-[10px] font-medium text-neutral-600">
                                        <span
                                            className="size-2.5 rounded-full"
                                            style={{
                                                backgroundColor: item.color,
                                            }}
                                        />
                                        {item.name}
                                    </span>
                                    <span className="text-[10px] font-semibold text-neutral-900">
                                        {item.total} ({percentage}%)
                                    </span>
                                </span>
                                <span className="block h-1.5 overflow-hidden rounded-full bg-neutral-100">
                                    <span
                                        className="block h-full rounded-full transition-all"
                                        style={{
                                            width: `${percentage}%`,
                                            backgroundColor: item.color,
                                        }}
                                    />
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

function BorrowerDistribution({ borrowings }: { borrowings: Borrowing[] }) {
    const [selectedType, setSelectedType] = useState('Semua');
    const distribution = useMemo(() => {
        const counts = new Map<string, number>();
        for (const borrowing of borrowings) {
            const label = borrowing.borrowerType || 'Lainnya';
            counts.set(label, (counts.get(label) ?? 0) + 1);
        }
        return Array.from(counts, ([name, total]) => ({ name, total })).sort(
            (left, right) => right.total - left.total,
        );
    }, [borrowings]);
    const total = distribution.reduce((sum, item) => sum + item.total, 0);
    const visible = distribution.filter(
        (item) => selectedType === 'Semua' || item.name === selectedType,
    );
    let start = 0;
    const gradient = distribution.length
        ? distribution
              .map((item, index) => {
                  const end = start + (item.total / total) * 100;
                  const section = `${chartColors[index % chartColors.length]} ${start}% ${end}%`;
                  start = end;
                  return section;
              })
              .join(', ')
        : '#E5E7EB 0% 100%';

    return (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
            <span className="text-[9px] font-semibold uppercase tracking-widest text-neutral-400">
                Statistik Pengguna
            </span>
            <h2 className="mt-2 text-sm font-semibold text-neutral-900">
                Distribusi Peminjam
            </h2>
            <p className="mt-1 text-[10px] text-neutral-400">
                Jumlah pengajuan menurut kategori peminjam.
            </p>
            <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
                <div
                    className="relative flex size-40 shrink-0 items-center justify-center rounded-full"
                    style={{ background: `conic-gradient(${gradient})` }}
                    aria-label={`${total} pengajuan peminjaman`}
                >
                    <div className="flex size-28 flex-col items-center justify-center rounded-full bg-white">
                        <span className="text-3xl font-bold text-neutral-950">
                            {total}
                        </span>
                        <span className="text-[9px] text-neutral-400">
                            Total pengajuan
                        </span>
                    </div>
                </div>
                <div className="w-full flex-1 space-y-3">
                    {distribution.length ? (
                        distribution.map((item, index) => {
                            const percentage =
                                total > 0
                                    ? Math.round((item.total / total) * 100)
                                    : 0;
                            return (
                                <button
                                    type="button"
                                    key={item.name}
                                    onClick={() =>
                                        setSelectedType(
                                            selectedType === item.name
                                                ? 'Semua'
                                                : item.name,
                                        )
                                    }
                                    className="block w-full text-left"
                                    aria-pressed={selectedType === item.name}
                                >
                                    <span className="mb-1.5 flex items-center justify-between">
                                        <span className="flex items-center gap-2 text-[10px] font-medium text-neutral-600">
                                            <span
                                                className="size-2.5 rounded-full"
                                                style={{
                                                    backgroundColor:
                                                        chartColors[
                                                            index %
                                                                chartColors.length
                                                        ],
                                                }}
                                            />
                                            {item.name}
                                        </span>
                                        <span className="text-[10px] font-semibold text-neutral-900">
                                            {item.total} ({percentage}%)
                                        </span>
                                    </span>
                                    <span className="block h-1.5 overflow-hidden rounded-full bg-neutral-100">
                                        <span
                                            className="block h-full rounded-full transition-all"
                                            style={{
                                                width: `${percentage}%`,
                                                backgroundColor:
                                                    chartColors[
                                                        index %
                                                            chartColors.length
                                                    ],
                                            }}
                                        />
                                    </span>
                                </button>
                            );
                        })
                    ) : (
                        <p className="text-xs text-neutral-400">
                            Belum ada data peminjaman.
                        </p>
                    )}
                </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-4">
                <button
                    type="button"
                    onClick={() => setSelectedType('Semua')}
                    className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold ${
                        selectedType === 'Semua'
                            ? 'bg-neutral-900 text-white'
                            : 'bg-neutral-100 text-neutral-600'
                    }`}
                >
                    Semua
                </button>
                {visible.map((item) => (
                    <span
                        key={item.name}
                        className="rounded-lg bg-neutral-100 px-3 py-1.5 text-[10px] text-neutral-600"
                    >
                        {item.name}: {item.total}
                    </span>
                ))}
            </div>
        </section>
    );
}

function AssetCategoryCard({ assets }: { assets: Asset[] }) {
    const categories = useMemo(() => {
        const counts = new Map<string, number>();
        for (const asset of assets) {
            const category = asset.category || 'Lainnya';
            counts.set(category, (counts.get(category) ?? 0) + 1);
        }
        return Array.from(counts, ([name, total]) => ({ name, total })).sort(
            (left, right) => right.total - left.total,
        );
    }, [assets]);
    const max = Math.max(1, ...categories.map((category) => category.total));

    return (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-sm font-semibold text-neutral-900">
                        Distribusi Kategori Aset
                    </h2>
                    <p className="mt-1 text-[10px] text-neutral-400">
                        Berdasarkan data katalog aset saat ini.
                    </p>
                </div>
                <span className="rounded-lg border border-neutral-200 px-3 py-1.5 text-[9px] text-neutral-500">
                    {assets.length} aset
                </span>
            </div>
            <div className="mt-6 space-y-4">
                {categories.length ? (
                    categories.map((category, index) => (
                        <div key={category.name}>
                            <div className="mb-1.5 flex justify-between gap-3 text-[10px]">
                                <span className="font-medium text-neutral-700">
                                    {category.name}
                                </span>
                                <span className="text-neutral-400">
                                    {category.total} aset ·{' '}
                                    {assets.length
                                        ? Math.round(
                                              (category.total /
                                                  assets.length) *
                                                  100,
                                          )
                                        : 0}
                                    %
                                </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                                <div
                                    className="h-full rounded-full transition-all"
                                    style={{
                                        width: `${(category.total / max) * 100}%`,
                                        backgroundColor:
                                            chartColors[
                                                index % chartColors.length
                                            ],
                                    }}
                                />
                            </div>
                        </div>
                    ))
                ) : (
                    <p className="py-6 text-center text-xs text-neutral-400">
                        Belum ada aset terdaftar.
                    </p>
                )}
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-neutral-100 pt-4">
                <div>
                    <p className="text-[10px] text-neutral-400">
                        Total kategori
                    </p>
                    <p className="mt-1 text-xl font-semibold text-neutral-900">
                        {categories.length}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] text-neutral-400">
                        Total aset
                    </p>
                    <p className="mt-1 text-xl font-semibold text-neutral-900">
                        {assets.length}
                    </p>
                </div>
            </div>
        </section>
    );
}

function PopularAssets({ borrowings }: { borrowings: Borrowing[] }) {
    const popular = useMemo(() => {
        const counts = new Map<string, { name: string; count: number }>();
        for (const borrowing of borrowings) {
            const borrowedAssets =
                borrowing.assets?.length > 0
                    ? borrowing.assets
                    : [
                          {
                              name: borrowing.asset || 'Aset',
                              quantity: borrowing.quantity || 1,
                          },
                      ];
            for (const asset of borrowedAssets) {
                const current = counts.get(asset.name) ?? {
                    name: asset.name,
                    count: 0,
                };
                current.count += asset.quantity || 1;
                counts.set(asset.name, current);
            }
        }
        return Array.from(counts.values())
            .sort((left, right) => right.count - left.count)
            .slice(0, 5);
    }, [borrowings]);
    const max = Math.max(1, ...popular.map((asset) => asset.count));

    return (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <span className="text-[9px] font-semibold uppercase tracking-widest text-neutral-400">
                        Statistik Aset
                    </span>
                    <h2 className="mt-2 text-sm font-semibold text-neutral-900">
                        Aset Paling Sering Diajukan
                    </h2>
                    <p className="mt-1 text-[10px] text-neutral-400">
                        Dihitung dari item pada data peminjaman.
                    </p>
                </div>
                <span className="flex size-10 items-center justify-center rounded-xl bg-neutral-100 text-neutral-800">
                    <Icon name="building" size={19} />
                </span>
            </div>
            <div className="mt-6 space-y-4">
                {popular.length ? (
                    popular.map((asset, index) => (
                        <div key={asset.name}>
                            <div className="mb-1.5 flex items-center justify-between gap-3">
                                <p className="truncate text-xs font-semibold text-neutral-800">
                                    {index + 1}. {asset.name}
                                </p>
                                <span className="shrink-0 text-xs font-bold text-neutral-900">
                                    {asset.count}x
                                </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                                <div
                                    className="h-full rounded-full transition-all"
                                    style={{
                                        width: `${(asset.count / max) * 100}%`,
                                        backgroundColor:
                                            chartColors[
                                                index % chartColors.length
                                            ],
                                    }}
                                />
                            </div>
                        </div>
                    ))
                ) : (
                    <p className="py-6 text-center text-xs text-neutral-400">
                        Belum ada riwayat peminjaman untuk dirangkum.
                    </p>
                )}
            </div>
            <p className="mt-6 rounded-xl bg-neutral-50 p-4 text-[10px] leading-5 text-neutral-500">
                Data ini membantu mengidentifikasi aset dengan permintaan tinggi
                untuk prioritas pemeriksaan dan perencanaan ketersediaan.
            </p>
        </section>
    );
}

function buildActivities(data: DashboardData, role: UserRole): Activity[] {
    const borrowingHref =
        role === 'peminjam'
            ? '/dashboard/peminjaman'
            : '/dashboard/peminjaman/persetujuan';
    const returnHref =
        role === 'peminjam'
            ? '/dashboard/pengembalian'
            : '/dashboard/pengembalian/pemeriksaan';
    const activities: Activity[] = [
        ...data.borrowings.map((borrowing) => ({
            id: `borrowing-${borrowing.id}`,
            category: 'borrowing' as const,
            title: 'Pengajuan peminjaman',
            detail: `${borrowing.asset || borrowing.assets?.[0]?.name || 'Aset'} · ${borrowing.borrower}`,
            date: dateOnly(borrowing.submittedAt),
            status: borrowing.approvalStatus,
            color: '#F97316',
            icon: 'clipboard-list' as const,
            href: borrowingHref,
        })),
        ...data.returns.map((request) => ({
            id: `return-${request.id}`,
            category: 'return' as const,
            title: 'Pengajuan pengembalian',
            detail: `${request.assets.map((asset) => asset.name).join(', ') || request.code} · ${request.borrower}`,
            date: dateOnly(request.submittedAt),
            status: request.assets.some((asset) => asset.inspectionCondition)
                ? 'Diperiksa'
                : 'Menunggu Pemeriksaan',
            color: '#EA580C',
            icon: 'package' as const,
            href: returnHref,
        })),
        ...data.complaints.flatMap((complaint) =>
            complaint.history?.length
                ? complaint.history.map((event, index) => ({
                      id: `complaint-${complaint.id}-${index}`,
                      category: 'complaint' as const,
                      title:
                          index === 0
                              ? 'Pengajuan laporan kerusakan'
                              : `Progres pengaduan: ${event.action}`,
                      detail: `${complaint.assetName} · ${event.note || complaint.title}`,
                      date: dateOnly(event.date),
                      status: event.status,
                      color: '#C2410C',
                      icon: 'wrench' as const,
                      href: '/dashboard/pengaduan/riwayat',
                  }))
                : [
                      {
                          id: `complaint-${complaint.id}`,
                          category: 'complaint' as const,
                          title: 'Laporan kerusakan',
                          detail: `${complaint.assetName} · ${complaint.reporter}`,
                          date: dateOnly(complaint.reportedAt),
                          status: complaint.status,
                          color: '#C2410C',
                          icon: 'wrench' as const,
                          href: '/dashboard/pengaduan/riwayat',
                      },
                  ],
        ),
    ];
    const sortedActivities = activities
        .filter((activity) => activity.date)
        .sort((left, right) => right.date.localeCompare(left.date));
    const visibleActivities = new Map<string, Activity>();
    for (const category of ['borrowing', 'return', 'complaint'] as const) {
        const latestForCategory = sortedActivities.find(
            (activity) => activity.category === category,
        );
        if (latestForCategory) {
            visibleActivities.set(latestForCategory.id, latestForCategory);
        }
    }
    for (const activity of sortedActivities) {
        if (visibleActivities.size >= 7) break;
        visibleActivities.set(activity.id, activity);
    }
    return Array.from(visibleActivities.values())
        .sort((left, right) => right.date.localeCompare(left.date))
        .slice(0, 7);
}

function RecentActivities({ activities }: { activities: Activity[] }) {
    return (
        <section className="rounded-2xl border border-neutral-200 bg-white">
            <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-5 sm:px-6">
                <div>
                    <h2 className="text-sm font-semibold text-neutral-900">
                        Aktivitas Terbaru
                    </h2>
                    <p className="mt-1 text-[10px] text-neutral-400">
                        Aktivitas transaksi terbaru dari modul FAMS.
                    </p>
                </div>
                <span className="rounded-lg bg-neutral-100 px-3 py-2 text-[9px] font-semibold text-neutral-600">
                    {activities.length} aktivitas
                </span>
            </div>
            {activities.length ? (
                <div className="divide-y divide-neutral-100">
                    {activities.map((activity) => (
                        <a
                            key={activity.id}
                            href={activity.href}
                            className="flex flex-col gap-3 px-5 py-4 transition hover:bg-neutral-50 sm:flex-row sm:items-center sm:px-6"
                        >
                            <span
                                className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-neutral-100"
                                style={{ color: activity.color }}
                            >
                                <Icon name={activity.icon} size={16} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-xs font-semibold text-neutral-800">
                                    {activity.title}
                                </span>
                                <span className="mt-1 block truncate text-[10px] text-neutral-400">
                                    {activity.detail}
                                </span>
                            </span>
                            <span className="flex items-center justify-between gap-4 sm:justify-end">
                                <span className="text-[10px] text-neutral-400">
                                    {formatDate(activity.date)}
                                </span>
                                <StatusBadge
                                    status={activity.status}
                                    className="rounded-full px-3 py-1"
                                >
                                    {displayStatus(activity.status)}
                                </StatusBadge>
                            </span>
                        </a>
                    ))}
                </div>
            ) : (
                <p className="p-8 text-center text-xs text-neutral-400">
                    Belum ada aktivitas transaksi.
                </p>
            )}
        </section>
    );
}

function SummaryCard({
    title,
    description,
    value,
    icon,
    href,
}: {
    title: string;
    description: string;
    value: number;
    icon: IconName;
    href: string;
}) {
    return (
        <a
            href={href}
            className="group flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md"
        >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700 transition group-hover:scale-105">
                <Icon name={icon} size={20} />
            </span>
            <span className="min-w-0">
                <span className="block text-xs font-semibold text-neutral-900">
                    {title}
                </span>
                <span className="mt-1 block text-[10px] leading-5 text-neutral-500">
                    {value} {description}
                </span>
                <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-primary-700">
                    Buka menu
                    <Icon name="arrow-right" size={12} />
                </span>
            </span>
            <Icon
                name="arrow-up-right"
                size={15}
                className="ml-auto shrink-0 text-neutral-300 transition group-hover:text-neutral-700"
            />
        </a>
    );
}

export default function DashboardIndex() {
    const { auth } = usePage<{
        auth: { user: DashboardUser | null };
    }>().props;
    const user = auth.user;
    const role = user?.role ?? 'peminjam';
    const [data, setData] = useState<DashboardData>({
        assets: [],
        borrowings: [],
        returns: [],
        complaints: [],
    });
    const [summary, setSummary] = useState<DashboardSummary>({
        assets: 0,
        items: 0,
        rooms: 0,
        locations: 0,
        users: 0,
        organizations: 0,
        borrowings: 0,
        returns: 0,
        complaints: 0,
        unreadNotifications: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);

    const refresh = useCallback(async () => {
        setLoading(true);
        setError('');
        const scope = role === 'peminjam' ? '' : '?scope=all';
        try {
            const [
                assetResult,
                borrowingResult,
                returnResult,
                complaintResult,
                dashboardSummary,
            ] = await Promise.all([
                    managementRequest<{ assets: Asset[] }>(
                        role === 'peminjam'
                            ? '/api/catalog/assets'
                            : '/api/admin/assets',
                    ),
                    managementRequest<{ borrowings: Borrowing[] }>(
                        `/api/borrowings${scope}`,
                    ),
                    managementRequest<{ returns: ReturnRequest[] }>(
                        `/api/returns${scope}`,
                    ),
                    managementRequest<{ complaints: Complaint[] }>(
                        '/api/complaints',
                    ),
                    managementRequest<{ summary: DashboardSummary }>(
                        '/api/dashboard/menu-counts',
                    ),
                ]);
            setData({
                assets: assetResult.assets,
                borrowings: borrowingResult.borrowings,
                returns: returnResult.returns,
                complaints: complaintResult.complaints,
            });
            if (!isDashboardSummary(dashboardSummary.summary)) {
                throw new Error('Ringkasan dashboard tidak valid.');
            }
            setSummary(dashboardSummary.summary);
        } catch (requestError) {
            setError(managementErrorMessage(requestError));
        } finally {
            setLoading(false);
        }
    }, [role]);

    useEffect(() => {
        void refresh();
    }, [refresh, refreshKey]);

    const activities = useMemo(
        () => buildActivities(data, role),
        [data, role],
    );
    const totalAssets = data.assets.length;
    const availableAssets = data.assets.filter(
        (asset) => asset.status === 'Tersedia',
    ).length;
    const borrowedAssets = data.assets.filter(
        (asset) => asset.status === 'Dipinjam',
    ).length;
    const maintenanceAssets = data.assets.filter(
        (asset) => asset.status === 'Maintenance',
    ).length;
    const pendingBorrowings = data.borrowings.filter(
        (borrowing) => borrowing.approvalStatus === 'Menunggu Persetujuan',
    ).length;
    const currentJakartaDate = jakartaDateParts();
    const formattedDate = new Date(
        Date.UTC(
            currentJakartaDate.year,
            currentJakartaDate.month - 1,
            currentJakartaDate.day,
            12,
        ),
    ).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
    });
    const manager = role === 'admin' || role === 'pengelola';
    const stats: {
        title: string;
        value: string;
        description: string;
        icon: IconName;
        trend: string;
    }[] = [
        {
            title: 'Total Aset',
            value: String(totalAssets),
            description: 'Aset terdaftar pada katalog',
            icon: 'building',
            trend: 'Data terkini',
        },
        {
            title: 'Aset Tersedia',
            value: String(availableAssets),
            description: 'Siap digunakan atau dipinjam',
            icon: 'shield',
            trend: `${totalAssets ? Math.round((availableAssets / totalAssets) * 100) : 0}% dari total`,
        },
        {
            title: 'Sedang Dipinjam',
            value: String(borrowedAssets),
            description: 'Aset dengan status dipinjam',
            icon: 'users',
            trend: `${data.borrowings.length} pengajuan tercatat`,
        },
        {
            title: manager ? 'Menunggu Persetujuan' : 'Pengajuan Diproses',
            value: String(pendingBorrowings),
            description: 'Peminjaman belum diputuskan',
            icon: 'clock',
            trend: 'Perlu ditinjau',
        },
    ];
    const managerStats = [
        {
            title: 'Menunggu Persetujuan',
            value: String(pendingBorrowings),
            description: 'Pengajuan peminjaman perlu ditinjau',
            icon: 'clock' as const,
            trend: 'Tindak lanjut',
        },
        {
            title: 'Pemeriksaan Pengembalian',
            value: String(
                data.returns.filter((request) =>
                    request.assets.some((asset) => !asset.inspectionCondition),
                ).length,
            ),
            description: 'Pengembalian belum diperiksa',
            icon: 'package' as const,
            trend: 'Perlu diperiksa',
        },
        {
            title: 'Laporan Kerusakan',
            value: String(
                data.complaints.filter(
                    (complaint) => complaint.status === 'Menunggu',
                ).length,
            ),
            description: 'Laporan menunggu tindak lanjut',
            icon: 'shield' as const,
            trend: 'Perlu ditinjau',
        },
        {
            title: 'Aset Maintenance',
            value: String(maintenanceAssets),
            description: 'Aset sedang dalam pemeliharaan',
            icon: 'wrench' as const,
            trend: 'Operasional',
        },
    ];
    const borrowerStats = [
        {
            title: 'Pengajuan Saya',
            value: String(data.borrowings.length),
            description: 'Total pengajuan peminjaman',
            icon: 'clipboard-list' as const,
            trend: 'Akun Anda',
        },
        {
            title: 'Menunggu Persetujuan',
            value: String(pendingBorrowings),
            description: 'Pengajuan belum diputuskan',
            icon: 'clock' as const,
            trend: 'Status terbaru',
        },
        {
            title: 'Pengembalian Saya',
            value: String(data.returns.length),
            description: 'Permohonan pengembalian tercatat',
            icon: 'package' as const,
            trend: 'Akun Anda',
        },
        {
            title: 'Laporan Saya',
            value: String(data.complaints.length),
            description: 'Laporan kerusakan yang dikirim',
            icon: 'wrench' as const,
            trend: 'Akun Anda',
        },
    ];
    const dashboardStats =
        role === 'peminjam'
            ? borrowerStats
            : role === 'pengelola'
              ? managerStats
              : stats;
    const adminCards: {
        title: string;
        description: string;
        value: number;
        icon: IconName;
        href: string;
    }[] = [
        {
            title: 'Data Aset',
            description: 'aset terdaftar dalam inventaris.',
            value: summary.assets,
            icon: 'package',
            href: '/dashboard/aset',
        },
        {
            title: 'Data Barang',
            description: 'barang tersedia sebagai master aset.',
            value: summary.items,
            icon: 'box',
            href: '/dashboard/aset/barang',
        },
        {
            title: 'Data Ruangan',
            description: 'ruangan terdaftar pada sistem.',
            value: summary.rooms,
            icon: 'building',
            href: '/dashboard/aset/ruangan',
        },
        {
            title: 'Data Lokasi',
            description: 'lokasi aset dan ruangan.',
            value: summary.locations,
            icon: 'map-pin',
            href: '/dashboard/aset/lokasi',
        },
        {
            title: 'Pengguna',
            description: 'akun terdaftar di FAMS.',
            value: summary.users,
            icon: 'users',
            href: '/dashboard/pengguna',
        },
        {
            title: 'Organisasi',
            description: 'organisasi dan unit terdaftar.',
            value: summary.organizations,
            icon: 'layers',
            href: '/dashboard/pengguna/organisasi',
        },
        {
            title: 'Peminjaman',
            description: 'pengajuan peminjaman tercatat.',
            value: summary.borrowings,
            icon: 'clipboard-list',
            href: '/dashboard/laporan/peminjaman',
        },
        {
            title: 'Pengembalian',
            description: 'pengembalian aset tercatat.',
            value: summary.returns,
            icon: 'rotate-ccw',
            href: '/dashboard/laporan/pengembalian',
        },
        {
            title: 'Pengaduan',
            description: 'laporan kerusakan tercatat.',
            value: summary.complaints,
            icon: 'shield',
            href: '/dashboard/pengaduan',
        },
        {
            title: 'Notifikasi Belum Dibaca',
            description: 'notifikasi menunggu dibaca.',
            value: summary.unreadNotifications,
            icon: 'bell',
            href: '/dashboard/notifikasi',
        },
        {
            title: 'Pesan Kontak',
            description: 'pesan masuk dari landing page.',
            value: summary.contactSubmissions ?? 0,
            icon: 'mail',
            href: '/dashboard/pengaturan/pesan-kontak',
        },
        {
            title: 'Konten Landing',
            description: 'artikel, FAQ, testimoni, dan subscriber.',
            value:
                (summary.articles ?? 0) +
                (summary.faqs ?? 0) +
                (summary.testimonials ?? 0) +
                (summary.subscribers ?? 0),
            icon: 'file-text',
            href: '/dashboard/pengaturan/artikel',
        },
    ];
    const managerCards = [
        {
            title: 'Data Aset',
            description: 'aset terdaftar dalam inventaris.',
            value: summary.assets,
            icon: 'package' as const,
            href: '/dashboard/aset',
        },
        {
            title: 'Data Barang',
            description: 'barang tersedia sebagai master aset.',
            value: summary.items,
            icon: 'box' as const,
            href: '/dashboard/aset/barang',
        },
        {
            title: 'Data Ruangan',
            description: 'ruangan terdaftar pada sistem.',
            value: summary.rooms,
            icon: 'building' as const,
            href: '/dashboard/aset/ruangan',
        },
        {
            title: 'Data Lokasi',
            description: 'lokasi aset dan ruangan.',
            value: summary.locations,
            icon: 'map-pin' as const,
            href: '/dashboard/aset/lokasi',
        },
        {
            title: 'Persetujuan Peminjaman',
            description: 'pengajuan menunggu tindak lanjut.',
            value: pendingBorrowings,
            icon: 'clock' as const,
            href: '/dashboard/peminjaman/persetujuan',
        },
        {
            title: 'Pemeriksaan Pengembalian',
            description: 'pengembalian menunggu pemeriksaan.',
            value: data.returns.filter((request) =>
                request.assets.some((asset) => !asset.inspectionCondition),
            ).length,
            icon: 'package' as const,
            href: '/dashboard/pengembalian/pemeriksaan',
        },
        {
            title: 'Laporan Kerusakan',
            description: 'laporan menunggu tindak lanjut.',
            value: data.complaints.filter(
                (complaint) => complaint.status === 'Menunggu',
            ).length,
            icon: 'shield' as const,
            href: '/dashboard/pengaduan',
        },
        {
            title: 'Pemeliharaan',
            description: 'aset dalam proses pemeliharaan.',
            value: maintenanceAssets,
            icon: 'wrench' as const,
            href: '/dashboard/pemeliharaan',
        },
        {
            title: 'Notifikasi Belum Dibaca',
            description: 'notifikasi menunggu dibaca.',
            value: summary.unreadNotifications,
            icon: 'bell' as const,
            href: '/dashboard/notifikasi',
        },
    ];
    const borrowerCards = [
        {
            title: 'Katalog Aset',
            description: 'aset tersedia untuk dipilih.',
            value: availableAssets,
            icon: 'package' as const,
            href: '/dashboard/aset/katalog',
        },
        {
            title: 'Peminjaman Saya',
            description: 'pengajuan tercatat di akun Anda.',
            value: data.borrowings.length,
            icon: 'clipboard-list' as const,
            href: '/dashboard/peminjaman',
        },
        {
            title: 'Pengembalian Saya',
            description: 'permohonan pengembalian tercatat.',
            value: data.returns.length,
            icon: 'package' as const,
            href: '/dashboard/pengembalian',
        },
        {
            title: 'Laporan Saya',
            description: 'laporan kerusakan yang dikirim.',
            value: data.complaints.length,
            icon: 'wrench' as const,
            href: '/dashboard/pengaduan/riwayat',
        },
        {
            title: 'Notifikasi Belum Dibaca',
            description: 'notifikasi menunggu dibaca.',
            value: summary.unreadNotifications,
            icon: 'bell' as const,
            href: '/dashboard/notifikasi',
        },
    ];
    const dashboardCards =
        role === 'peminjam'
            ? borrowerCards
            : role === 'pengelola'
              ? managerCards
              : adminCards;

    return (
        <DashboardLayout>
            <Head title="Dashboard — FAMS" />
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title={`${greeting(currentJakartaDate.hour)}, ${
                        user?.name ?? 'Pengguna'
                    }!`}
                    description={
                        role === 'peminjam'
                            ? 'Pantau status peminjaman, pengembalian, dan laporan Anda dalam satu tempat.'
                            : role === 'pengelola'
                              ? 'Pantau antrean persetujuan, pengembalian, kerusakan, dan pemeliharaan aset.'
                              : 'Pantau ringkasan aset dan aktivitas terbaru FAMS yang diperbarui dari data operasional.'
                    }
                    contextLabel={
                        role === 'peminjam'
                            ? 'Dashboard Peminjam'
                            : role === 'pengelola'
                              ? 'Dashboard Pengelola'
                              : 'Dashboard Administrator'
                    }
                    icon="chart"
                    statusLabel={
                        loading ? 'Memperbarui data' : 'Data operasional'
                    }
                    actionsClassName="min-[560px]:flex-nowrap min-[560px]:gap-1"
                    actions={
                        <>
                            <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-white px-2 py-2 text-[9px] font-semibold text-neutral-950 shadow-lg">
                                <Icon name="calendar" size={14} />
                                {formattedDate}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    setRefreshKey((key) => key + 1)
                                }
                                disabled={loading}
                                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-white/20 bg-white/10 px-2 py-2 text-[9px] font-medium text-white/90 transition hover:bg-white/15 disabled:opacity-50"
                            >
                                <Icon
                                    name="refresh-cw"
                                    size={13}
                                    className={loading ? 'animate-spin' : ''}
                                />
                                {loading ? 'Memuat data' : 'Perbarui data'}
                            </button>
                        </>
                    }
                />

                {error && (
                    <div
                        role="alert"
                        className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center"
                    >
                        <Icon name="alert-circle" size={18} />
                        <p className="flex-1">{error}</p>
                        <button
                            type="button"
                            onClick={() => setRefreshKey((key) => key + 1)}
                            className="font-semibold underline"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}

                <section>
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-sm font-semibold text-neutral-900">
                                {role === 'peminjam'
                                    ? 'Ringkasan Aktivitas Saya'
                                    : role === 'pengelola'
                                      ? 'Tugas Operasional'
                                      : 'Ringkasan Operasional'}
                            </h2>
                            <p className="mt-1 text-[10px] text-neutral-400">
                                {role === 'peminjam'
                                    ? 'Status transaksi dan laporan pada akun Anda.'
                                    : role === 'pengelola'
                                      ? 'Prioritas yang perlu ditindaklanjuti pengelola.'
                                      : 'Statistik aset dan transaksi berdasarkan data terkini.'}
                            </p>
                        </div>
                        {loading && (
                            <span className="text-[10px] text-neutral-400">
                                Memperbarui...
                            </span>
                        )}
                    </div>
                    <DashboardMetricVisibility>
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                            {dashboardStats.map((stat, index) => (
                                <DashboardMetricCard
                                    key={stat.title}
                                    label={stat.title}
                                    value={stat.value}
                                    description={stat.description}
                                    icon={stat.icon}
                                    trend={stat.trend}
                                    index={index}
                                />
                            ))}
                        </div>
                    </DashboardMetricVisibility>
                </section>

                {role !== 'admin' && (
                    <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                        <BorrowingChart borrowings={data.borrowings} />
                        <BorrowingStatusChart
                            borrowings={data.borrowings}
                            scopeLabel={
                                role === 'peminjam'
                                    ? 'pada akun Anda'
                                    : 'dari semua pengguna'
                            }
                        />
                    </section>
                )}

                {role === 'admin' && (
                    <>
                        <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                            <BorrowingChart borrowings={data.borrowings} />
                            <BorrowerDistribution
                                borrowings={data.borrowings}
                            />
                        </section>

                        <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                            <AssetCategoryCard assets={data.assets} />
                            <PopularAssets borrowings={data.borrowings} />
                        </section>
                    </>
                )}

                <RecentActivities activities={activities} />

                <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {dashboardCards.map((card) => (
                        <SummaryCard key={card.title} {...card} />
                    ))}
                </section>

                <div className="flex flex-col justify-between gap-2 border-t border-neutral-200 pt-4 sm:flex-row sm:items-center">
                    <p className="text-[9px] text-neutral-400">
                        FAMS · Faculty Asset Management System
                    </p>
                    <p className="text-[9px] text-neutral-400">
                        Statistik, aktivitas, dan kalender bersumber dari data
                        transaksi.
                    </p>
                </div>
            </div>
        </DashboardLayout>
    );
}
