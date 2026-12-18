import type { PublicAiImageTool } from '@/lib/ai-image-tools-public';
import { CatalogCarousel } from './CatalogCarousel';

interface Props {
  tools: PublicAiImageTool[];
  onOpenTool: (tool: PublicAiImageTool) => void;
}

export function LandingToolDirectory({tools, onOpenTool}: Props) {
  return <CatalogCarousel kind="galeri-visual" items={tools.map(tool => ({
    id: tool.id,
    name: tool.title,
    description: tool.description,
    image: tool.id === 'product-9-panel-campaign-storyboard'
      ? '/previews/ai-image-tools/tools/9-panel-product-campaign-generator.jpg' : tool.previewUrl,
    fallback: tool.fallbackUrl,
    onStart: () => onOpenTool(tool),
  }))}/>;
}
