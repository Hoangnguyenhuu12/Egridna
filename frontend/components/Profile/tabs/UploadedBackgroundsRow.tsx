// Egridna: the "Yours" row of the background picker. Up to five pictures
// uploaded from the user's own computer, 5MB each, that they can pick or
// delete.
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpTrayIcon, TrashIcon } from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import { getApiPath } from '../../../config/paths';
import { useToast } from '../../Shared/ToastContext';
import {
    deleteUploadedBackground,
    listUploadedBackgrounds,
    MAX_BACKGROUND_BYTES,
    MAX_UPLOADED_BACKGROUNDS,
    uploadBackground,
    UploadedBackground,
} from '../../../utils/backgroundsService';

interface UploadedBackgroundsRowProps {
    contentBackground: string | null;
    onContentBackgroundChange: (background: string | null) => void;
}

const ACCEPT = 'image/jpeg,image/png,image/gif,image/webp';

// Egridna: how sharp a picture will look once it covers the page. The page
// is compared with a 1920x1080 screen: a picture that has to be stretched
// more than twice looks smudgy, so it is refused; one stretched a little is
// allowed with a warning. People are told this in plain words, not pixels.
export type Sharpness = 'good' | 'fair' | 'soft' | 'poor';
export const sharpnessOf = (width: number, height: number): Sharpness => {
    const scale = Math.min(width / 1920, height / 1080);
    if (scale >= 0.8) return 'good';
    if (scale >= 0.5) return 'fair';
    return 'poor';
};

// Egridna: a big picture can still be blurry in itself (shaken or out of
// focus). Compare the fine detail at page size with the detail at a quarter
// of it: a sharp photo keeps detail when enlarged, a blurry one loses it.
// Smooth pictures (gradients, mist) have little detail at either size and
// are left alone. Tuned on the Unsplash set: their lowest fine/coarse ratio
// is 0.18 (a bokeh shot); a shaken phone photo measured 0.10.
const laplacianVariance = (source: CanvasImageSource, w: number, h: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const grey = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
        grey[i] =
            0.299 * data[i * 4] +
            0.587 * data[i * 4 + 1] +
            0.114 * data[i * 4 + 2];
    }
    let sum = 0;
    let sumSq = 0;
    let n = 0;
    for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
            const k = y * w + x;
            const l =
                4 * grey[k] -
                grey[k - 1] -
                grey[k + 1] -
                grey[k - w] -
                grey[k + w];
            sum += l;
            sumSq += l * l;
            n++;
        }
    }
    if (!n) return null;
    const mean = sum / n;
    return sumSq / n - mean * mean;
};

export const looksBlurry = (
    source: CanvasImageSource,
    width: number,
    height: number
): boolean => {
    try {
        const fineW = Math.min(1600, width);
        const fine = laplacianVariance(
            source,
            fineW,
            Math.round((height * fineW) / width)
        );
        const coarse = laplacianVariance(
            source,
            400,
            Math.round((height * 400) / width)
        );
        if (fine === null || coarse === null) return false;
        if (coarse < 50) return false; // smooth picture, nothing to judge
        return fine < 40 && fine / coarse < 0.13;
    } catch {
        return false;
    }
};

const pictureSize = async (
    file: File
): Promise<{ width: number; height: number; blurry: boolean } | null> => {
    if (typeof createImageBitmap !== 'function') return null;
    try {
        const bitmap = await createImageBitmap(file);
        const { width, height } = bitmap;
        const blurry =
            sharpnessOf(width, height) === 'poor'
                ? false
                : looksBlurry(bitmap, width, height);
        bitmap.close?.();
        return { width, height, blurry };
    } catch {
        return null;
    }
};

interface Pending {
    file: File;
    url: string;
    sharpness: Sharpness;
}

const UploadedBackgroundsRow: React.FC<UploadedBackgroundsRowProps> = ({
    contentBackground,
    onContentBackgroundChange,
}) => {
    const { t } = useTranslation();
    const { showErrorToast } = useToast();
    const [pictures, setPictures] = useState<UploadedBackground[]>([]);
    const [busy, setBusy] = useState(false);
    const [pending, setPending] = useState<Pending | null>(null);
    // Pictures already saved that turned out too small, by id.
    const [blurry, setBlurry] = useState<Record<string, boolean>>({});
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        let cancelled = false;
        listUploadedBackgrounds()
            .then((list) => {
                if (!cancelled) setPictures(list);
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, []);

    const full = pictures.length >= MAX_UPLOADED_BACKGROUNDS;

    const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        if (file.size > MAX_BACKGROUND_BYTES) {
            showErrorToast(
                t(
                    'profile.backgroundTooBig',
                    'The picture is larger than 5MB. Pick a smaller one.'
                )
            );
            return;
        }
        const size = await pictureSize(file);
        if (!size) {
            // The browser cannot read it here: let the server decide.
            await upload(file);
            return;
        }
        setPending({
            file,
            url: URL.createObjectURL(file),
            sharpness:
                sharpnessOf(size.width, size.height) === 'poor'
                    ? 'poor'
                    : size.blurry
                      ? 'soft'
                      : sharpnessOf(size.width, size.height),
        });
    };

    const closePreview = () => {
        if (pending) URL.revokeObjectURL(pending.url);
        setPending(null);
    };

    const upload = async (file: File) => {
        setBusy(true);
        try {
            const created = await uploadBackground(file);
            setPictures((list) => [...list, created]);
            onContentBackgroundChange(created.id);
        } catch (error) {
            showErrorToast(
                error instanceof Error
                    ? error.message
                    : t('profile.backgroundUploadFailed', 'Upload failed')
            );
        } finally {
            setBusy(false);
        }
    };

    const confirmPreview = async () => {
        if (!pending || pending.sharpness === 'poor') return;
        const { file } = pending;
        closePreview();
        await upload(file);
    };

    const pickAnother = () => {
        closePreview();
        inputRef.current?.click();
    };

    const onDelete = async (picture: UploadedBackground) => {
        setBusy(true);
        try {
            await deleteUploadedBackground(picture.filename);
            setPictures((list) => list.filter((p) => p.id !== picture.id));
            if (contentBackground === picture.id) {
                onContentBackgroundChange(null);
            }
        } catch (error) {
            showErrorToast(
                error instanceof Error
                    ? error.message
                    : t('profile.backgroundDeleteFailed', 'Delete failed')
            );
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mb-5" data-testid="uploaded-backgrounds">
            <h5 className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {t('profile.backgroundCategory.yours', 'Yours')}{' '}
                <span className="font-normal text-gray-500 dark:text-gray-400">
                    ({pictures.length}/{MAX_UPLOADED_BACKGROUNDS})
                </span>
            </h5>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mb-2">
                {t(
                    'profile.backgroundUploadHint',
                    'Upload up to 5 pictures from your computer, 5MB each. Only you can see them.'
                )}{' '}
                {t(
                    'profile.backgroundUploadTip',
                    'For a sharp result use an original photo from your phone or camera, ideally a wide one, not a screenshot or a picture saved from a chat.'
                )}
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {pictures.map((picture) => {
                    const selected = contentBackground === picture.id;
                    return (
                        <div key={picture.id} className="group relative">
                            <button
                                type="button"
                                onClick={() =>
                                    onContentBackgroundChange(picture.id)
                                }
                                aria-pressed={selected}
                                aria-label={t(
                                    'profile.backgroundUseYours',
                                    'Use this picture'
                                )}
                                className={`block w-full aspect-[16/10] overflow-hidden rounded-md bg-gray-100 dark:bg-gray-800 focus:outline-none ${
                                    selected
                                        ? 'ring-2 ring-gray-900 dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-gray-900'
                                        : 'focus-visible:ring-2 focus-visible:ring-gray-500'
                                }`}
                            >
                                <img
                                    src={getApiPath(picture.url)}
                                    alt=""
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                    onLoad={(e) => {
                                        const img = e.currentTarget;
                                        const w = img.naturalWidth;
                                        const h = img.naturalHeight;
                                        if (
                                            sharpnessOf(w, h) === 'poor' ||
                                            looksBlurry(img, w, h)
                                        ) {
                                            setBlurry((b) => ({
                                                ...b,
                                                [picture.id]: true,
                                            }));
                                        }
                                    }}
                                />
                                {blurry[picture.id] && (
                                    <span
                                        className="absolute bottom-1 left-1 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold text-white"
                                        title={t(
                                            'profile.backgroundBlurryHint',
                                            'This picture looks blurry on the page. Delete it and upload a sharper or original photo.'
                                        )}
                                        data-testid="background-blurry-badge"
                                    >
                                        {t(
                                            'profile.backgroundBlurry',
                                            'Blurry'
                                        )}
                                    </span>
                                )}
                                {selected && (
                                    <CheckCircleIcon className="absolute top-1 left-1 h-4 w-4 text-white drop-shadow" />
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => onDelete(picture)}
                                disabled={busy}
                                aria-label={t(
                                    'profile.backgroundDelete',
                                    'Delete this picture'
                                )}
                                title={t(
                                    'profile.backgroundDelete',
                                    'Delete this picture'
                                )}
                                className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity disabled:opacity-40"
                            >
                                <TrashIcon className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    );
                })}
                {!full && (
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        disabled={busy}
                        className="flex aspect-[16/10] flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-gray-500 hover:text-gray-700 dark:hover:text-gray-200 transition-colors disabled:opacity-50"
                        data-testid="upload-background"
                    >
                        <ArrowUpTrayIcon className="h-5 w-5" />
                        <span className="text-[11px] font-medium">
                            {busy
                                ? t('profile.backgroundUploading', 'Uploading…')
                                : t(
                                      'profile.backgroundUpload',
                                      'Upload a picture'
                                  )}
                        </span>
                    </button>
                )}
            </div>
            {pending && (
                <BackgroundPreview
                    pending={pending}
                    onCancel={closePreview}
                    onPickAnother={pickAnother}
                    onConfirm={confirmPreview}
                />
            )}
            <input
                ref={inputRef}
                type="file"
                accept={ACCEPT}
                className="hidden"
                onChange={onFile}
                data-testid="upload-background-input"
            />
        </div>
    );
};

const MESSAGES: Record<Sharpness, { key: string; text: string; tone: string }> =
    {
        good: {
            key: 'profile.backgroundSharpGood',
            text: 'Looks sharp. This picture is big enough to cover the whole page.',
            tone: 'border-green-500/40 bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-200',
        },
        fair: {
            key: 'profile.backgroundSharpFair',
            text: 'A little small: stretched over the whole page it will look slightly soft. You can still use it, but a bigger version of the photo will look better.',
            tone: 'border-amber-500/40 bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200',
        },
        soft: {
            key: 'profile.backgroundSharpSoft',
            text: 'This photo looks blurry in itself, as if the camera moved or was out of focus, so it will look blurry as a background too. You can still use it, but if you have a sharper shot of it, use that one.',
            tone: 'border-amber-500/40 bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200',
        },
        poor: {
            key: 'profile.backgroundSharpPoor',
            text: "This picture is too small: stretched over the whole page it turns blurry and blocky, as you can see above. That usually happens with screenshots, thumbnails and photos sent through Zalo, Messenger or Facebook. Pick the original photo from your phone's gallery or your camera instead.",
            tone: 'border-red-500/40 bg-red-50 text-red-800 dark:bg-red-900/30 dark:text-red-200',
        },
    };

// Egridna: like Gmail's theme picker, the picture is shown the way it will
// cover the page before anything is saved.
const BackgroundPreview: React.FC<{
    pending: Pending;
    onCancel: () => void;
    onPickAnother: () => void;
    onConfirm: () => void;
}> = ({ pending, onCancel, onPickAnother, onConfirm }) => {
    const { t } = useTranslation();
    const message = MESSAGES[pending.sharpness];
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onCancel]);
    const poor = pending.sharpness === 'poor';
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="background-preview-title"
            data-testid="background-preview"
        >
            <div className="w-full max-w-2xl rounded-2xl bg-white p-5 dark:bg-gray-900">
                <h3
                    id="background-preview-title"
                    className="mb-3 text-base font-semibold text-gray-900 dark:text-white"
                >
                    {t('profile.backgroundPreviewTitle', 'How it will look')}
                </h3>
                {/* The same 16:9 crop the page uses, at full width. */}
                <div
                    className="aspect-video w-full rounded-lg bg-gray-200 bg-cover bg-center dark:bg-gray-800"
                    style={{ backgroundImage: `url(${pending.url})` }}
                />
                <p
                    className={`mt-4 rounded-lg border px-3 py-2 text-sm ${message.tone}`}
                    data-testid={`background-sharpness-${pending.sharpness}`}
                >
                    {t(message.key, message.text)}
                </p>
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="rounded-md px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                        {t('common.cancel', 'Cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={onPickAnother}
                        className={`rounded-md px-4 py-2 text-sm font-medium ${
                            poor
                                ? 'bg-gray-900 text-white hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200'
                                : 'border border-gray-300 text-gray-800 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-800'
                        }`}
                    >
                        {t(
                            'profile.backgroundPickAnother',
                            'Pick another picture'
                        )}
                    </button>
                    {!poor && (
                        <button
                            type="button"
                            onClick={onConfirm}
                            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200"
                            data-testid="background-preview-use"
                        >
                            {t('profile.backgroundUseIt', 'Use this picture')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UploadedBackgroundsRow;
