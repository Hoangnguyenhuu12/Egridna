import React from 'react';
import { addDays, startOfWeek } from 'date-fns';
import CalendarTimeGrid, { CalendarGridProps } from './CalendarTimeGrid';
import { useFirstDayOfWeek } from './useFirstDayOfWeek';

const CalendarWeekView: React.FC<CalendarGridProps & { currentDate: Date }> = ({
    currentDate,
    ...props
}) => {
    const weekStartsOn = useFirstDayOfWeek();
    const first = startOfWeek(currentDate, { weekStartsOn });
    const days = Array.from({ length: 7 }, (_, day) => addDays(first, day));
    return <CalendarTimeGrid days={days} {...props} />;
};

export default CalendarWeekView;
