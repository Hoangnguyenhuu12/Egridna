import React, { useEffect } from 'react';
import {
    Squares2X2Icon,
    ChevronRightIcon,
    PlusIcon,
} from '@heroicons/react/24/outline';
import { Location } from 'react-router-dom';
import { Area } from '../../entities/Area';
import { useTranslation } from 'react-i18next';
import { useCan } from '../../hooks/useCan';
import { useSidebarSectionExpanded } from '../../hooks/useSidebarSectionExpanded';

interface SidebarAreasProps {
    handleNavClick: (path: string, title: string, icon: JSX.Element) => void;
    location: Location;
    isDarkMode: boolean;
    openAreaModal: (area: Area | null) => void;
    areas: Area[];
}

const getAreaPath = (area: Area) => {
    const slug = area.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    return `/area/${area.uid}-${slug}`;
};

const SidebarAreas: React.FC<SidebarAreasProps> = ({
    handleNavClick,
    location,
    openAreaModal,
    areas,
}) => {
    const { t } = useTranslation();
    const canCreateAreas = useCan('create_projects');
    const [isExpanded, setIsExpanded] = useSidebarSectionExpanded('areas');

    useEffect(() => {
        if (areas.some((area) => getAreaPath(area) === location.pathname)) {
            setIsExpanded(true);
        }
    }, [location.pathname, areas.length]);

    const isAreasPageActive = location.pathname === '/areas';

    const itemClass = (path: string) =>
        `group flex justify-between items-center rounded-xl pl-[52px] pr-3 py-2 min-h-[44px] text-[15px] cursor-pointer text-gray-500 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 ${
            location.pathname === path ? 'bg-gray-100 dark:bg-gray-800' : ''
        }`;

    const navigate = (area: Area) =>
        handleNavClick(
            getAreaPath(area),
            area.name,
            <Squares2X2Icon className="h-4 w-4 mr-2" />
        );

    return (
        <ul className="flex flex-col">
            <li
                className={`group flex justify-between items-center px-3 py-2 min-h-[52px] rounded-xl cursor-pointer hover:bg-gray-100 dark:hover:bg-white/5 ${
                    isAreasPageActive ? 'bg-gray-100 dark:bg-white/5' : ''
                }`}
                onClick={() => {
                    if (areas.length > 0) setIsExpanded((v) => !v);
                }}
            >
                <span
                    className={`flex items-center text-[15px] tracking-[0.03em] font-extrabold uppercase hover:text-gray-900 dark:hover:text-white ${
                        isAreasPageActive
                            ? 'text-gray-900 dark:text-white'
                            : 'text-gray-600 dark:text-gray-300'
                    }`}
                    onClick={(e) => {
                        e.stopPropagation();
                        handleNavClick(
                            '/areas',
                            'Areas',
                            <Squares2X2Icon className="h-5 w-5 mr-2" />
                        );
                    }}
                >
                    <Squares2X2Icon className="h-7 w-7 mr-3 shrink-0" />
                    {t('sidebar.areas')}
                </span>
                <div className="flex items-center gap-1">
                    {canCreateAreas && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                openAreaModal(null);
                            }}
                            className="-my-2 flex h-11 w-11 items-center justify-center rounded-xl opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity text-gray-400 dark:text-gray-500 hover:text-black dark:hover:text-white focus:outline-none"
                            aria-label={t('areas.addArea', 'Add Area')}
                            title={t('areas.addArea', 'Add Area')}
                        >
                            <PlusIcon className="h-5 w-5" />
                        </button>
                    )}
                    {areas.length > 0 && (
                        <>
                            <span className="text-[14px] font-bold text-gray-400 dark:text-gray-500 tabular-nums">
                                {areas.length}
                            </span>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsExpanded((v) => !v);
                                }}
                                aria-expanded={isExpanded}
                                className="-my-2 -mr-3 flex h-11 w-11 items-center justify-center text-gray-400 dark:text-gray-500 hover:text-black dark:hover:text-white focus:outline-none"
                            >
                                <ChevronRightIcon
                                    className="h-4 w-4 transition-transform duration-150"
                                    style={{
                                        transform: isExpanded
                                            ? 'rotate(90deg)'
                                            : 'none',
                                    }}
                                />
                            </button>
                        </>
                    )}
                </div>
            </li>

            {isExpanded && (
                <li className="p-0 list-none">
                    <div className="max-h-[336px] overflow-y-auto flex flex-col gap-0.5 mb-1.5">
                        {areas.map((area) => (
                            <div
                                key={area.uid}
                                className={itemClass(getAreaPath(area))}
                                onClick={() => navigate(area)}
                            >
                                <span className="truncate min-w-0">
                                    {area.name}
                                </span>
                            </div>
                        ))}
                    </div>
                </li>
            )}
        </ul>
    );
};

export default SidebarAreas;
