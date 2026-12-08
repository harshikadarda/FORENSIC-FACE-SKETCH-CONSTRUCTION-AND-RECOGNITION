import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Eye, Scan, CircleUserRound, User, Smile } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { DatasetImage } from "@shared/schema";

interface FeatureLibraryProps {
  onFeatureDrag?: (feature: DatasetImage) => void;
}

export function FeatureLibrary({ onFeatureDrag }: FeatureLibraryProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: images = [] } = useQuery<DatasetImage[]>({
    queryKey: ["/api/dataset"],
  });

  const categories = [
    { id: "eyes", name: "Eyes", icon: Eye },
    { id: "nose", name: "Nose", icon: Scan },
    { id: "mouth", name: "Mouth", icon: CircleUserRound },
    { id: "face", name: "Face Shape", icon: User },
    { id: "hair", name: "Hair", icon: User },
    { id: "mustache", name: "Mustache", icon: Smile },
  ];

  const filteredImages = images.filter(
    (image) =>
      image.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      image.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDragStart = (e: React.DragEvent, feature: DatasetImage) => {
    e.dataTransfer.effectAllowed = "copy";
    e.dataTransfer.setData("feature", JSON.stringify(feature));
    e.dataTransfer.setData("text/plain", feature.name); // Fallback
    console.log("Drag started:", feature);
    
    if (onFeatureDrag) {
      onFeatureDrag(feature);
    }
  };

  return (
    <div className="h-full flex flex-col bg-gradient-to-b from-card to-card/50 overflow-hidden">
      <div className="p-4 border-b shrink-0 bg-card/80 backdrop-blur-sm">
        <h2 className="text-xs font-bold uppercase tracking-wider mb-3 text-primary flex items-center gap-2">
          <div className="h-1.5 w-1.5 rounded-full bg-primary"></div>
          Feature Library
        </h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search features..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 bg-background/50"
            data-testid="input-feature-search"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 min-h-0">
        {images.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No dataset images. Upload some in the Dataset tab.
          </p>
        ) : (
          <Accordion type="multiple" defaultValue={["eyes", "nose", "mouth", "face", "hair", "mustache"]}>
            {categories.map((category) => {
              const categoryFeatures = filteredImages.filter(
                (f) => f.category === category.id
              );
              const Icon = category.icon;

              if (categoryFeatures.length === 0) return null;

              return (
                <AccordionItem key={category.id} value={category.id}>
                  <AccordionTrigger className="hover:no-underline py-3">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      <span className="font-medium">{category.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({categoryFeatures.length})
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      {categoryFeatures.map((feature) => (
                        <div
                          key={feature.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, feature)}
                          className="aspect-square cursor-move"
                          data-testid={`card-feature-${feature.id}`}
                        >
                          <Card className="w-full h-full flex items-center justify-center hover-elevate active-elevate-2 overflow-visible p-2 bg-muted/10">
                            <img
                              src={feature.imageUrl}
                              alt={feature.name}
                              className="w-full h-full object-contain pointer-events-none"
                            />
                          </Card>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}
      </div>
    </div>
  );
}
