import { IMultiSigListItem } from '../../../../types';
import { ArgsTable } from '../ArgsTable';
import { StyledTableCell, StyledTableWrapper } from '../ArgsTable/styles';
import { DetailsData } from '../DetailsData';
import { SignersDropdown } from '../SignersDropdown';

interface IListItemDetailsProps {
  item: IMultiSigListItem;
  detailsExpanded: boolean;
  showStatus?: boolean;
  isHistorical?: boolean;
}

export const ListItemDetails: React.FC<IListItemDetailsProps> = ({
  item,
  detailsExpanded,
  showStatus = false,
  isHistorical = false,
}) => {
  return (
    <>
      <DetailsData
        item={item}
        showStatus={showStatus}
        isHistorical={isHistorical}
      />
      {detailsExpanded && (
        <>
          <SignersDropdown votes={item.votes} isHistorical={isHistorical} />
          {item.args ? (
            <ArgsTable
              rawArgs={item.args}
              module={item.module}
              call={item.call}
            />
          ) : (
            <StyledTableWrapper>
              <StyledTableCell>Arguments unavailable</StyledTableCell>
            </StyledTableWrapper>
          )}
        </>
      )}
    </>
  );
};
