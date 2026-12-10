import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import '../../../../css/src/skeleton.css'; // Needed to test sizing and hidden, which is controlled by CSS

import { Skeleton } from './skeleton';

beforeAll(() => {
  document.getAnimations = () => [];
});

afterEach(() => {
  vi.restoreAllMocks();
});

const getSize = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return { width: Math.round(width), height: Math.round(height) };
};

describe('Skeleton', () => {
  it('should render skeleton', () => {
    render(<Skeleton data-testid={'skeleton-text'} />);

    expect(screen.getByTestId('skeleton-text')).toBeInTheDocument();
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

  it('should size the svg from its width and height attributes', () => {
    render(
      <>
        <Skeleton data-testid='rectangle' width={200} height={100} />
        <Skeleton data-testid='circle' variant='circle' width={48} />
      </>,
    );

    expect(getSize(screen.getByTestId('rectangle'))).toEqual({
      width: 200,
      height: 100,
    });
    expect(getSize(screen.getByTestId('circle'))).toEqual({
      width: 48,
      height: 48,
    });
  });

  it('should render a span with data-text for the text variant', () => {
    render(<Skeleton data-testid='skeleton' variant='text' width={5} />);
    const skeleton = screen.getByTestId('skeleton');

    expect(skeleton.tagName).toBe('SPAN');
    expect(skeleton).toHaveAttribute('data-text', '-----');
    expect(skeleton).not.toHaveAttribute('width');
  });

  it('should render a span and warn when it has children and is sized', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Skeleton data-testid='skeleton' width={200}>
        Content
      </Skeleton>,
    );
    const skeleton = screen.getByTestId('skeleton');

    expect(skeleton.tagName).toBe('SPAN');
    expect(skeleton).not.toHaveAttribute('width');
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('width and height have no effect with children'),
    );
  });

  it('should render an svg when children render nothing', () => {
    render(
      <Skeleton data-testid='skeleton' width={200} height={100}>
        {false}
      </Skeleton>,
    );

    expect(screen.getByTestId('skeleton').tagName.toLowerCase()).toBe('svg');
  });

  it('should ignore width and height and warn with asChild', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Skeleton asChild width={200} height={100}>
        <div data-testid='skeleton' />
      </Skeleton>,
    );
    const skeleton = screen.getByTestId('skeleton');

    expect(skeleton.tagName).toBe('DIV');
    expect(skeleton).toHaveClass('ds-skeleton');
    expect(skeleton).not.toHaveAttribute('width');
    expect(skeleton).not.toHaveAttribute('height');
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('width and height have no effect with asChild'),
    );
  });

  it('should not warn when sized without children', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Skeleton width={200} height={100} />);

    expect(warn).not.toHaveBeenCalled();
  });

  it('should hide a sized skeleton with the hidden attribute', () => {
    render(<Skeleton data-testid='skeleton' hidden width={200} height={100} />);

    expect(screen.getByTestId('skeleton')).not.toBeVisible();
  });

  it('should let children define the size of a circle skeleton', () => {
    render(
      <Skeleton data-testid='skeleton' variant='circle'>
        <span style={{ display: 'inline-block', width: 48, height: 48 }} />
      </Skeleton>,
    );

    expect(getSize(screen.getByTestId('skeleton')).width).toBe(48);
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
