import { toFormattedTimestamp } from '~/helpers/dateTime';
import { StyledInfoItem } from '../styles';

interface IDateTimeCellProps {
  date: Date | null;
  fallback: string;
}

export const DateTimeCell: React.FC<IDateTimeCellProps> = ({
  date,
  fallback,
}) => (
  <StyledInfoItem>
    {date ? toFormattedTimestamp(date, 'YYYY-MM-DD / HH:mm:ss') : fallback}
  </StyledInfoItem>
);
