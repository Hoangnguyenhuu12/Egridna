import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeftIcon } from '@heroicons/react/20/solid';

interface DetailHeaderProps {
    title: React.ReactNode;
    actions?: React.ReactNode;
}

// Egridna: the title row of a page about one thing (a tag, goal, area,
// project, view or habit). Same place and size as the list pages: name on
// the left, buttons on the right, the first card right under it.
const DetailHeader: React.FC<DetailHeaderProps> = ({ title, actions }) => (
    <div
        className="mb-6 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2"
        data-testid="detail-header"
    >
        <div className="min-w-0 flex-1 basis-48">{title}</div>
        {actions && (
            <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
    </div>
);

interface BackChipProps {
    to: string;
    label: string;
}

// The way back to the list, as the first item of the card's info line.
export const BackChip: React.FC<BackChipProps> = ({ to, label }) => (
    <Link
        to={to}
        className="inline-flex items-center gap-0.5 rounded-md bg-gray-100 py-0.5 pl-1 pr-2 font-medium text-gray-600 transition-colors hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
    >
        <ChevronLeftIcon className="h-4 w-4" />
        {label}
    </Link>
);

export default DetailHeader;
