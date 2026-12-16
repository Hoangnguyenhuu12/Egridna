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

// Egridna: a picture narrower than this looks blocky when stretched across
// the page, so the user is told (it is still saved).
const SHARP_MIN_WIDTH = 1280;

const pictureWidth = async (file: File): Promise<number | null> => {
    if (typeof createImageBitmap !== 'function') return null;
    try {
        const bitmap = await createImageBitmap(file);
        const width = bitmap.width;
        bitmap.close?.();
        return width;
    } catch {
        return null;
    }
};

const UploadedBackgroundsRow: React.FC<UploadedBackgroundsRowProps> = ({
    contentBackground,
    onContentBackgroundChange,
}) => {
    const { t } = useTranslation();
    const { showErrorToast } = useToast();
    const [pictures, setPictures] = useState<UploadedBackground[]>([]);
    const [busy, setBusy] = useState(false);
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
        const width = await pictureWidth(file);
        if (width !== null && width < SHARP_MIN_WIDTH) {
            showErrorToast(
                t('profile.backgroundTooSmall', {
                    width,
                    min: SHARP_MIN_WIDTH,
                    defaultValue:
                        'This picture is only {{width}}px wide, so it will look blurry. For a sharp background use one at least {{min}}px wide.',
                })
            );
        }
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
                                />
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

export default UploadedBackgroundsRow;
