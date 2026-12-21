import React from 'react';
import CalendarTimeGrid, { CalendarGridProps } from './CalendarTimeGrid';

const CalendarDayView: React.FC<CalendarGridProps & { currentDate: Date }> = ({
    currentDate,
    ...props
}) => <CalendarTimeGrid days={[currentDate]} {...props} />;

export default CalendarDayView;
