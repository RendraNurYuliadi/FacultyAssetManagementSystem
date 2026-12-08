import 'server-only';
import { timingSafeEqual } from 'node:crypto';

export const RFID_DEVICE_ID = 'fams-rfid-esp12f-01';
export const RFID_DEVICE_COMMANDS_COLLECTION = 'rfid_device_commands';
export const RFID_DEVICE_STATUS_COLLECTION = 'rfid_device_status';

export type RfidDeviceState = 'ready' | 'processing' | 'success' | 'failed';

export type RfidDeviceCommand = {
    _id: string;
    command: 'restart';
    commandId: string;
    requestedAt: Date;
    expiresAt: Date;
    requestedBy: string;
};

export type RfidDeviceEvent = {
    id: string;
    state: RfidDeviceState;
    message: string;
    occurredAt: Date;
};

export type RfidDeviceStatusDocument = {
    _id: string;
    state: RfidDeviceState;
    message: string;
    lastSeenAt: Date;
    lastEventAt: Date;
    events: RfidDeviceEvent[];
};

export function isRfidDeviceTokenConfigured() {
    const token = process.env.RFID_DEVICE_TOKEN;
    return Boolean(token && token.length >= 32);
}

export function authorizeRfidDeviceRequest(request: Request) {
    const expectedToken = process.env.RFID_DEVICE_TOKEN;
    if (!expectedToken || expectedToken.length < 32) return null;

    const authorization = request.headers.get('authorization') ?? '';
    const match = /^Bearer ([\x21-\x7e]+)$/.exec(authorization);
    if (!match) return false;

    const supplied = Buffer.from(match[1], 'utf8');
    const expected = Buffer.from(expectedToken, 'utf8');
    return (
        supplied.length === expected.length &&
        timingSafeEqual(supplied, expected)
    );
}
