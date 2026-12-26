import { ClientAppEntry } from '../../components/ClientAppEntry';
import { WORKSPACE_SLUGS } from '../../lib/routes';

export function generateStaticParams() {
  return WORKSPACE_SLUGS.map((section) => ({ section }));
}

export default function WorkspaceSectionPage() {
  return <ClientAppEntry />;
}
