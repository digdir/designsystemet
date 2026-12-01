import { Button, Card, Heading, Paragraph } from '@digdir/designsystemet-react';

// The landing view: import a config into this file.
export function HomeView({
  onImport,
}: {
  onImport: () => void;
}): React.JSX.Element {
  return (
    <div className='home-view'>
      <Card data-color='neutral'>
        <Heading level={2} data-size='sm'>
          Import to Figma
        </Heading>
        <Paragraph>
          Paste a config file from the theme builder to create or update the
          variables and styles in this file.
        </Paragraph>
        <Button onClick={onImport}>Import</Button>
      </Card>
    </div>
  );
}
