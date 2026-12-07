import styled from 'styled-components';

export const StyledTruncatedText = styled.span<{
  $maxWidth: number;
  $keepCase?: boolean;
}>`
  display: inline-block;
  /* Past 1440px the card grows with the screen: give the text a share of it */
  max-width: ${({ $maxWidth }) =>
    `max(${$maxWidth}px, calc(${$maxWidth}px + (100vw - 1440px) * 0.2))`};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
  ${({ $keepCase }) => ($keepCase ? 'text-transform: none;' : '')}
`;
