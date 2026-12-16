// Egridna: page backgrounds uploaded from the user's own computer.
import { getApiPath } from '../config/paths';
import { getCsrfToken } from './csrfService';

export interface UploadedBackground {
    id: string; // "upload:<filename>", the value saved as contentBackground
    filename: string;
    url: string; // "/uploads/backgrounds/<filename>"
}

export const MAX_UPLOADED_BACKGROUNDS = 5;
export const MAX_BACKGROUND_BYTES = 5 * 1024 * 1024;

const errorFrom = async (response: Response, fallback: string) => {
    try {
        const body = await response.json();
        return new Error(body.error || fallback);
    } catch {
        return new Error(fallback);
    }
};

export const listUploadedBackgrounds = async (): Promise<
    UploadedBackground[]
> => {
    const response = await fetch(getApiPath('profile/backgrounds'), {
        credentials: 'include',
    });
    if (!response.ok) {
        throw await errorFrom(response, 'Could not load your pictures');
    }
    const data = await response.json();
    return data.backgrounds || [];
};

// Egridna: big photos are shrunk in the browser before upload, the way mail
// apps do: at most 2560px on the long side (still sharp on a 4K screen) and
// under 3.5 MB, which also keeps them under the 4.5 MB request limit of
// serverless hosts. Smaller files are sent untouched.
const UPLOAD_TARGET_BYTES = 3.5 * 1024 * 1024;
const MAX_SIDE = 2560;

export const shrinkForUpload = async (file: File): Promise<File> => {
    if (file.size <= UPLOAD_TARGET_BYTES) return file;
    if (
        typeof createImageBitmap !== 'function' ||
        typeof document === 'undefined'
    ) {
        return file;
    }
    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(
            1,
            MAX_SIDE / Math.max(bitmap.width, bitmap.height)
        );
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return file;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close?.();
        for (const quality of [0.92, 0.85, 0.78]) {
            const blob = await new Promise<Blob | null>((resolve) =>
                canvas.toBlob(resolve, 'image/jpeg', quality)
            );
            if (blob && blob.size <= UPLOAD_TARGET_BYTES) {
                const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
                return new File([blob], name, { type: 'image/jpeg' });
            }
        }
    } catch {
        // fall through: send the original and let the server decide
    }
    return file;
};

export const uploadBackground = async (
    original: File
): Promise<UploadedBackground> => {
    const file = await shrinkForUpload(original);
    const formData = new FormData();
    formData.append('background', file);
    const response = await fetch(getApiPath('profile/backgrounds'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'x-csrf-token': await getCsrfToken() },
        body: formData,
    });
    if (!response.ok) {
        throw await errorFrom(response, 'Could not upload the picture');
    }
    const data = await response.json();
    return data.background;
};

export const deleteUploadedBackground = async (
    filename: string
): Promise<void> => {
    const response = await fetch(
        getApiPath(`profile/backgrounds/${encodeURIComponent(filename)}`),
        {
            method: 'DELETE',
            credentials: 'include',
            headers: { 'x-csrf-token': await getCsrfToken() },
        }
    );
    if (!response.ok) {
        throw await errorFrom(response, 'Could not delete the picture');
    }
};
