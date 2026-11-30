import type { Meta, StoryObj } from '@storybook/react-vite';

import { CoverTile } from '../../src/components/cover-tile';

const meta = {
  component: CoverTile,
  title: 'Components/CoverTile',
  parameters: { layout: 'centered' },
  args: { label: 'Evening news', seed: 'evening-news', kind: 'Clip', size: 'md', ratio: '1:1' }
} satisfies Meta<typeof CoverTile>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithImage: Story = {
  args: { src: 'https://picsum.photos/seed/cover-tile/240/240', label: 'Evening news' }
};

export const Fallback: Story = {
  args: { seed: 'Lucia Bianchi', label: 'Lucia Bianchi theme' }
};

export const BrokenImageFallsBack: Story = {
  args: { src: 'https://invalid.example/missing.jpg', seed: 'Broken art', label: 'Broken art' }
};

export const Small: Story = { args: { size: 'sm', seed: 'small' } };
export const Large: Story = { args: { size: 'lg', seed: 'large' } };
export const Video16x9: Story = { args: { ratio: '16:9', size: 'lg', posterSrc: 'https://picsum.photos/seed/poster/480/270', label: 'Clip poster' } };
export const OnAir: Story = { args: { badge: <span className='rounded-full bg-terracotta px-2 py-0.5 text-[11px] font-semibold text-white'>On air</span>, label: 'Scene on air', seed: 'scene' } };
export const DarkSurface: Story = {
  args: { seed: 'dark', label: 'Dark surface' },
  decorators: [(Story) => <div className='dark rounded-xl bg-deep-sea p-6'><Story /></div>]
};

const everySize = ['sm', 'md', 'lg', 'fill'] as const;

/** Every size with image, fallback and broken-image art, on the light and the dark surface. */
export const EverySizeLightAndDark: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className='flex flex-col gap-4'>
      {(['light', 'dark'] as const).map((theme) => (
        <div key={theme} className={theme === 'dark' ? 'dark rounded-xl bg-deep-sea p-4' : 'rounded-xl bg-light-sand p-4'}>
          {everySize.map((size) => (
            <div key={size} className='mb-3 flex w-80 items-start gap-3'>
              <CoverTile size={size} seed={`${theme}-${size}-image`} label={`${theme} ${size} image`} kind='Clip' src='https://picsum.photos/seed/cover-tile/240/240' />
              <CoverTile size={size} seed={`${theme}-${size}`} label={`${theme} ${size} fallback`} kind='Song' />
              <CoverTile size={size} seed={`${theme}-${size}-broken`} label={`${theme} ${size} broken`} src='https://invalid.example/missing.jpg' />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
};
