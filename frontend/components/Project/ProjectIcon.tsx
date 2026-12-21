import React from 'react';
import { projectIcon } from '../../constants/projectIcons';
import { twemojiClass, twemojiUrl } from '../Shared/Icons/twemoji';

interface ProjectIconProps {
    project: { name?: string | null; icon?: string | null };
    className?: string;
}

/** Egridna: a project's picture. It only decorates the name beside it. */
const ProjectIcon: React.FC<ProjectIconProps> = ({
    project,
    className = 'h-6 w-6',
}) => {
    const file = projectIcon(project);
    return (
        <img
            src={twemojiUrl(file)}
            alt=""
            draggable={false}
            data-icon={file}
            className={`shrink-0 ${twemojiClass(file)} ${className}`}
        />
    );
};

export default ProjectIcon;
