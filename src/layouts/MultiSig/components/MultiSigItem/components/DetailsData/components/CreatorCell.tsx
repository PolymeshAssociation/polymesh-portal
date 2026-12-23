import { CopyToClipboard } from '~/components';
import { formatDid } from '~/helpers/formatters';
import { StyledInfoItem, StyledCopyWrap } from '../styles';

export const CreatorCell = ({ creator }: { creator: string | null }) =>
  creator ? (
    <StyledCopyWrap>
      <StyledInfoItem>{formatDid(creator)}</StyledInfoItem>
      <CopyToClipboard value={creator} />
    </StyledCopyWrap>
  ) : (
    <StyledInfoItem>-</StyledInfoItem>
  );
