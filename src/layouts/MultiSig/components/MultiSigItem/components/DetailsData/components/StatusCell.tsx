import { ProposalStatus } from '@polymeshassociation/polymesh-sdk/types';
import { StyledStatus } from '../styles';

const STATUS_LABELS: Record<ProposalStatus, string> = {
  [ProposalStatus.Active]: 'Active',
  [ProposalStatus.Expired]: 'Expired',
  [ProposalStatus.Failed]: 'Failed',
  [ProposalStatus.Invalid]: 'Invalid',
  [ProposalStatus.Rejected]: 'Rejected',
  [ProposalStatus.Successful]: 'Success',
};

export const StatusCell = ({ status }: { status: ProposalStatus }) => (
  <StyledStatus className={STATUS_LABELS[status].toLowerCase()}>
    {STATUS_LABELS[status]}
  </StyledStatus>
);
