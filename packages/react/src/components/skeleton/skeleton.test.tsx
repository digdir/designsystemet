import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { Skeleton } from './skeleton';

beforeAll(() => {
  document.getAnimations = () => [];
});

describe('Skeleton', () => {
  it('should render skeleton', () => {
    render(<Skeleton data-testid={'skeleton-text'} />);

    expect(screen.getByTestId('skeleton-text'));
  });

  it('should render a span when not sized', () => {
    render(<Skeleton data-testid='skeleton' />);

    expect(screen.getByTestId('skeleton').tagName).toBe('SPAN');
  });

  it('should render an svg with width and height attributes when sized', () => {
    render(<Skeleton data-testid='skeleton' width={200} height='50%' />);
    const skeleton = screen.getByTestId('skeleton');

    expect(skeleton.tagName.toLowerCase()).toBe('svg');
    expect(skeleton).toHaveAttribute('width', '200');
    expect(skeleton).toHaveAttribute('height', '50%');
    expect(skeleton).toHaveAttribute('aria-hidden', 'true');
    expect(skeleton).toHaveClass('ds-skeleton');
  });

  it('should render a span with data-text for the text variant', () => {
    render(<Skeleton data-testid='skeleton' variant='text' width={5} />);
    const skeleton = screen.getByTestId('skeleton');

    expect(skeleton.tagName).toBe('SPAN');
    expect(skeleton).toHaveAttribute('data-text', '-----');
    expect(skeleton).not.toHaveAttribute('width');
  });

  it('should render a span when it has children', () => {
    render(
      <Skeleton data-testid='skeleton' width={200}>
        Content
      </Skeleton>,
    );

    expect(screen.getByTestId('skeleton').tagName).toBe('SPAN');
  });

  it('should not render inline style when server-side rendered', () => {
    const html = renderToString(
      <>
        <Skeleton width={200} height={100} />
        <Skeleton variant='circle' width='3rem' />
        <Skeleton variant='text' width={10} />
        <Skeleton height='50%' />
      </>,
    );

    expect(html).not.toContain('style=');
  });
});
