import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { Avatar } from '../avatar/avatar';
import { AvatarStack } from './avatar-stack';

describe('AvatarStack', () => {
  it('should render avatars in a list', () => {
    render(
      <AvatarStack>
        <Avatar aria-label='Ola Nordmann'>ON</Avatar>
        <Avatar aria-label='Kari Nordmann'>KN</Avatar>
      </AvatarStack>,
    );

    expect(screen.getByRole('list')).toHaveClass('ds-avatar-stack');
  });

  it('should not render inline style when server-side rendered', () => {
    const html = renderToString(
      <AvatarStack expandable>
        <Avatar aria-label='Ola Nordmann'>ON</Avatar>
      </AvatarStack>,
    );

    expect(html).not.toContain('style=');
  });
});
