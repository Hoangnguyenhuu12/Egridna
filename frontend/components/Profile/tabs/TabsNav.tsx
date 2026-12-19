import React, { useState } from 'react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';

interface TabConfig {
    id: string;
    name: string;
    icon: React.ReactNode;
    group: string; // Egridna: heading the tab sits under
    featureFlag?: string; // Optional feature flag to conditionally show tab
}

interface TabsNavProps {
    tabs: TabConfig[];
    // A folded group shows its tabs once opened, or while one of them is open.
    groups: { id: string; name: string; folded?: boolean }[];
    activeTab: string;
    onChange: (id: string) => void;
}

const TabsNav: React.FC<TabsNavProps> = ({
    tabs,
    groups,
    activeTab,
    onChange,
}) => {
    const [opened, setOpened] = useState<string[]>([]);
    return (
        <nav className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0 scrollbar-hide">
            {groups.map((group) => {
                const groupTabs = tabs.filter((tab) => tab.group === group.id);
                if (groupTabs.length === 0) return null;
                const open =
                    !group.folded ||
                    opened.includes(group.id) ||
                    groupTabs.some((tab) => tab.id === activeTab);
                return (
                    <div
                        key={group.id}
                        role="group"
                        aria-label={group.name}
                        className="flex lg:flex-col gap-2 lg:gap-1 flex-shrink-0"
                    >
                        {group.folded && (
                            <button
                                type="button"
                                aria-expanded={open}
                                onClick={() =>
                                    setOpened((current) =>
                                        current.includes(group.id)
                                            ? current.filter(
                                                  (id) => id !== group.id
                                              )
                                            : [...current, group.id]
                                    )
                                }
                                className="flex flex-shrink-0 items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-medium text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                            >
                                {group.name}
                                <ChevronDownIcon
                                    className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
                                />
                            </button>
                        )}
                        {open &&
                            groupTabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => onChange(tab.id)}
                                    className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors whitespace-nowrap flex-shrink-0 lg:w-full ${
                                        activeTab === tab.id
                                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                            : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700/50'
                                    }`}
                                >
                                    <span className="mr-2 lg:mr-3 flex-shrink-0">
                                        {tab.icon}
                                    </span>
                                    <span className="text-left">
                                        {tab.name}
                                    </span>
                                </button>
                            ))}
                    </div>
                );
            })}
        </nav>
    );
};

export type { TabConfig };
export default TabsNav;
