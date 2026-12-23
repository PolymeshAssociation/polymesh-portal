import { IMultiSigListItem } from '../../../../../types';
import { CallCell } from './CallCell';
import { CreatorCell } from './CreatorCell';
import { DateTimeCell } from './DateTimeCell';
import { ModuleCell } from './ModuleCell';
import { VoteCell } from './VotesCell';
import { StatusCell } from './StatusCell';
import {
  StyledInfo,
  StyledInfoBlock,
  StyledInfoItem,
  StyledInfoLink,
} from '../styles';

interface IDetailsProps {
  item: IMultiSigListItem;
  showStatus: boolean;
  isHistorical: boolean;
}

const createSubscanExtrinsicUrl = (
  createdBlockId: string,
  extrinsicIdx: number,
) => {
  return `${
    import.meta.env.VITE_SUBSCAN_URL
  }extrinsic/${createdBlockId}-${extrinsicIdx}`;
};

const createSubscanBlockEventsUrl = (createdBlockId: string) => {
  return `${import.meta.env.VITE_SUBSCAN_URL}block/${createdBlockId}?tab=event`;
};

export const DetailsData: React.FC<IDetailsProps> = ({
  item,
  showStatus,
  isHistorical,
}) => {
  return (
    <StyledInfo>
      <StyledInfoBlock>
        Proposal ID
        {item.createdBlockId === null || item.extrinsicIdx === null ? (
          <StyledInfoItem>{item.proposalId}</StyledInfoItem>
        ) : (
          <StyledInfoLink
            href={createSubscanExtrinsicUrl(
              item.createdBlockId,
              item.extrinsicIdx,
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            {item.proposalId}
          </StyledInfoLink>
        )}
      </StyledInfoBlock>
      {isHistorical && item.updatedBlockId !== null && (
        <StyledInfoBlock>
          Updated Block
          <StyledInfoLink
            href={createSubscanBlockEventsUrl(item.updatedBlockId)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {item.updatedBlockId}
          </StyledInfoLink>
        </StyledInfoBlock>
      )}
      <StyledInfoBlock>
        Creator
        <CreatorCell creator={item.creatorAccount} />
      </StyledInfoBlock>
      <StyledInfoBlock>
        Module
        <ModuleCell module={item.module} />
      </StyledInfoBlock>
      <StyledInfoBlock>
        Call
        <CallCell call={item.call} />
      </StyledInfoBlock>
      <StyledInfoBlock>
        Approvals / Rejections
        <VoteCell
          approvalCount={item.approvalCount}
          rejectionCount={item.rejectionCount}
          hideVotes={isHistorical}
        />
      </StyledInfoBlock>
      <StyledInfoBlock>
        Created at
        <DateTimeCell date={item.createdAt} fallback="-" />
      </StyledInfoBlock>
      {item.failureReason && (
        <StyledInfoBlock>
          Failure reason
          <StyledInfoItem title={item.failureReason.details ?? undefined}>
            {item.failureReason.errorType}
          </StyledInfoItem>
        </StyledInfoBlock>
      )}
      <StyledInfoBlock className="right">
        {showStatus ? (
          <>
            Status
            <StatusCell status={item.status} />
          </>
        ) : (
          <>
            Expiry
            <DateTimeCell date={item.expiry} fallback="Never" />
          </>
        )}
      </StyledInfoBlock>
    </StyledInfo>
  );
};
