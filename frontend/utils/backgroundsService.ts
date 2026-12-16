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

export const uploadBackground = async (
    file: File
): Promise<UploadedBackground> => {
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
