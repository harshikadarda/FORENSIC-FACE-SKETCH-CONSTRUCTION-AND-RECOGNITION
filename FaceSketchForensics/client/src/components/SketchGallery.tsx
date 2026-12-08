import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Trash2, Calendar, Eye, Download } from "lucide-react";
import type { Sketch } from "@shared/schema";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type PlacedFeature = {
  id: string;
  featureId: string;
  name: string;
  imageUrl: string;
  x: number;
  y: number;
  rotation: number;
  scale: number;
};

type SketchGalleryProps = {
  onLoadSketch: (sketch: Sketch) => void;
};

function SketchPreview({ features }: { features: PlacedFeature[] }) {
  const canvasSize = 800;

  const getCenteredFeatures = () => {
    if (features.length === 0) return { features: [], offsetX: 0, offsetY: 0 };
    
    const minX = Math.min(...features.map(f => f.x));
    const maxX = Math.max(...features.map(f => f.x));
    const minY = Math.min(...features.map(f => f.y));
    const maxY = Math.max(...features.map(f => f.y));
    
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    
    const offsetX = (canvasSize / 2) - centerX;
    const offsetY = (canvasSize / 2) - centerY;
    
    return { offsetX, offsetY };
  };

  const { offsetX, offsetY } = getCenteredFeatures();

  return (
    <div 
      className="relative w-full bg-white dark:bg-gray-100 rounded-md overflow-hidden border"
      style={{ aspectRatio: "1/1" }}
    >
      {features.length === 0 ? (
        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">
          Empty sketch
        </div>
      ) : (
        <div 
          className="absolute origin-top-left"
          style={{
            width: `${canvasSize}px`,
            height: `${canvasSize}px`,
            transform: "scale(0.25)",
            transformOrigin: "top left",
          }}
        >
          {features.map((feature) => {
            const featureScale = feature.scale || 1;
            return (
              <img
                key={feature.id}
                src={feature.imageUrl}
                alt={feature.name}
                className="absolute"
                style={{
                  left: `${feature.x + offsetX}px`,
                  top: `${feature.y + offsetY}px`,
                  transform: `translate(-50%, -50%) rotate(${feature.rotation || 0}deg) scale(${featureScale})`,
                  maxWidth: "200px",
                  maxHeight: "200px",
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SketchGallery({ onLoadSketch }: SketchGalleryProps) {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);

  const { data: sketches = [], isLoading } = useQuery<Sketch[]>({
    queryKey: ["/api/sketches"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/sketches/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sketches"] });
      toast({
        title: "Sketch Deleted",
        description: "The sketch has been removed.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDownloadAll = async () => {
    setIsDownloading(true);
    try {
      const response = await fetch('/api/sketches/download/all', {
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Failed to download sketches');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sketches_${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Downloaded",
        description: `All ${sketches.length} sketches saved as ZIP file`,
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Could not download sketches",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Loading sketches...</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-6 bg-gradient-to-b from-background to-muted/20">
      <div className="max-w-5xl mx-auto w-full flex flex-col flex-1 min-h-0">
        <div className="mb-6 flex-shrink-0 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight" data-testid="text-gallery-title">My Sketches</h2>
            <p className="text-muted-foreground text-sm mt-1">
              View and manage your saved face sketches
            </p>
          </div>
          {sketches.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadAll}
              disabled={isDownloading}
              className="shadow-sm"
              data-testid="button-download-all"
            >
              <Download className="h-4 w-4 mr-2" />
              {isDownloading ? "Downloading..." : "Download All"}
            </Button>
          )}
        </div>

        {sketches.length === 0 ? (
          <Card className="p-12 text-center border-dashed border-2">
            <div className="h-16 w-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
              <Eye className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground mb-2 font-medium">No sketches saved yet</p>
            <p className="text-sm text-muted-foreground">
              Go to the Sketch Builder tab to create your first sketch
            </p>
          </Card>
        ) : (
          <div className="flex-1 overflow-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {sketches.map((sketch) => (
              <Card
                key={sketch.id}
                className="overflow-hidden hover-elevate transition-all duration-300 hover:shadow-lg group"
                data-testid={`card-sketch-${sketch.id}`}
              >
                <div className="p-3 bg-muted/30">
                  <SketchPreview features={sketch.features as PlacedFeature[]} />
                </div>
                <div className="p-4 border-t bg-card">
                  <h3 className="font-semibold truncate" data-testid={`text-sketch-name-${sketch.id}`}>
                    {sketch.name}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5">
                    <Calendar className="h-3 w-3" />
                    <span data-testid={`text-sketch-date-${sketch.id}`}>
                      {new Date(sketch.createdAt!).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1 shadow-sm"
                      onClick={() => onLoadSketch(sketch)}
                      data-testid={`button-open-sketch-${sketch.id}`}
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      Open
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          data-testid={`button-delete-sketch-${sketch.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Sketch?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{sketch.name}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteMutation.mutate(sketch.id)}
                            data-testid={`button-confirm-delete-${sketch.id}`}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </Card>
            ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
