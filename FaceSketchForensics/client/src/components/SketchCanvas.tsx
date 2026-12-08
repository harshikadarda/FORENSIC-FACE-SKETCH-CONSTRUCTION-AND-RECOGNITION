import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Undo2, Trash2, RotateCw, Save, ZoomIn, ZoomOut, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import type { DatasetImage } from "@shared/schema";

interface PlacedFeature {
  id: string;
  featureId: string;
  name: string;
  imageUrl: string;
  x: number;
  y: number;
  rotation: number;
  scale: number;
}

interface SketchCanvasProps {
  onClearCanvas?: () => void;
  onSaveSketch?: (features: PlacedFeature[]) => void;
  initialFeatures?: PlacedFeature[];
}

export function SketchCanvas({ onClearCanvas, onSaveSketch, initialFeatures = [] }: SketchCanvasProps) {
  const { toast } = useToast();
  const canvasRef = useRef<HTMLDivElement>(null);
  const [placedFeatures, setPlacedFeatures] = useState<PlacedFeature[]>(initialFeatures);
  const [selectedFeature, setSelectedFeature] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (initialFeatures.length > 0 && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      
      // Calculate bounding box of all features in normalized coordinates
      const minX = Math.min(...initialFeatures.map(f => f.x));
      const maxX = Math.max(...initialFeatures.map(f => f.x));
      const minY = Math.min(...initialFeatures.map(f => f.y));
      const maxY = Math.max(...initialFeatures.map(f => f.y));
      
      // Calculate center of features in normalized coordinates (800x800)
      const featuresCenterX = (minX + maxX) / 2;
      const featuresCenterY = (minY + maxY) / 2;
      
      // Calculate offset to center features (in normalized coords)
      const offsetX = 400 - featuresCenterX;
      const offsetY = 400 - featuresCenterY;
      
      // Apply offset and denormalize to current canvas size
      const centeredFeatures = initialFeatures.map(f => ({
        ...f,
        x: ((f.x + offsetX) / 800) * rect.width,
        y: ((f.y + offsetY) / 800) * rect.height,
      }));
      setPlacedFeatures(centeredFeatures);
    } else if (initialFeatures.length > 0) {
      setPlacedFeatures(initialFeatures);
    }
  }, [initialFeatures]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const featureData = e.dataTransfer.getData("feature");
    console.log("Drop event - feature data:", featureData);
    
    if (featureData) {
      const feature: DatasetImage = JSON.parse(featureData);
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const newFeature: PlacedFeature = {
        id: `placed-${Date.now()}`,
        featureId: feature.id,
        name: feature.name,
        imageUrl: feature.imageUrl,
        x,
        y,
        rotation: 0,
        scale: 1,
      };

      setPlacedFeatures([...placedFeatures, newFeature]);
      console.log("Feature placed:", newFeature);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleUndo = () => {
    if (placedFeatures.length > 0) {
      setPlacedFeatures(placedFeatures.slice(0, -1));
      console.log("Undo action");
    }
  };

  const handleClear = () => {
    setPlacedFeatures([]);
    setSelectedFeature(null);
    if (onClearCanvas) {
      onClearCanvas();
    }
    console.log("Canvas cleared");
  };

  const handleRotate = () => {
    if (selectedFeature) {
      setPlacedFeatures(
        placedFeatures.map((f) =>
          f.id === selectedFeature ? { ...f, rotation: (f.rotation + 90) % 360 } : f
        )
      );
      console.log("Rotate feature");
    }
  };

  const handleDeleteSelected = () => {
    if (selectedFeature) {
      setPlacedFeatures(placedFeatures.filter((f) => f.id !== selectedFeature));
      setSelectedFeature(null);
      console.log("Delete selected feature");
    }
  };

  const handleScaleChange = (value: number[]) => {
    if (selectedFeature) {
      setPlacedFeatures(
        placedFeatures.map((f) =>
          f.id === selectedFeature ? { ...f, scale: value[0] } : f
        )
      );
    }
  };

  const handleWheel = (e: React.WheelEvent, featureId: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    setPlacedFeatures(
      placedFeatures.map((f) => {
        if (f.id === featureId) {
          const delta = e.deltaY > 0 ? -0.1 : 0.1;
          const newScale = Math.max(0.5, Math.min(3, f.scale + delta));
          return { ...f, scale: newScale };
        }
        return f;
      })
    );
  };

  const handleSave = () => {
    if (onSaveSketch && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const normalizedFeatures = placedFeatures.map(f => ({
        ...f,
        x: (f.x / rect.width) * 800,
        y: (f.y / rect.height) * 800,
      }));
      onSaveSketch(normalizedFeatures);
    }
  };

  const handleDownload = async () => {
    if (!canvasRef.current || placedFeatures.length === 0) return;
    
    setIsDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get canvas context');

      const canvasRect = canvasRef.current.getBoundingClientRect();
      canvas.width = 800;
      canvas.height = 800;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const loadImage = (src: string): Promise<HTMLImageElement> => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });
      };

      for (const feature of placedFeatures) {
        const img = await loadImage(feature.imageUrl);
        
        const normalizedX = (feature.x / canvasRect.width) * 800;
        const normalizedY = (feature.y / canvasRect.height) * 800;
        
        ctx.save();
        ctx.translate(normalizedX, normalizedY);
        ctx.rotate((feature.rotation * Math.PI) / 180);
        ctx.scale(feature.scale, feature.scale);
        
        const maxSize = 200;
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const width = img.width * scale;
        const height = img.height * scale;
        
        ctx.drawImage(img, -width / 2, -height / 2, width, height);
        ctx.restore();
      }

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `sketch-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();

      toast({
        title: "Downloaded",
        description: "Sketch saved to your device",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Could not download the sketch",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleFeatureMouseDown = (e: React.MouseEvent, featureId: string) => {
    e.stopPropagation();
    const feature = placedFeatures.find(f => f.id === featureId);
    if (!feature) return;

    setIsDragging(featureId);
    setSelectedFeature(featureId);
    
    // Calculate offset from mouse position to feature center
    setDragOffset({
      x: e.clientX - feature.x,
      y: e.clientY - feature.y,
    });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - dragOffset.x;
    const y = e.clientY - rect.top - dragOffset.y;

    setPlacedFeatures(
      placedFeatures.map((f) =>
        f.id === isDragging ? { ...f, x: e.clientX - rect.left, y: e.clientY - rect.top } : f
      )
    );
  };

  const handleCanvasMouseUp = () => {
    setIsDragging(null);
  };

  return (
    <div className="h-full flex flex-col bg-background overflow-hidden">
      <div className="p-3 border-b flex items-center justify-between gap-2 shrink-0">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Sketch Canvas
        </h2>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleUndo}
            disabled={placedFeatures.length === 0}
            data-testid="button-undo"
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleRotate}
            disabled={!selectedFeature}
            data-testid="button-rotate"
          >
            <RotateCw className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClear}
            disabled={placedFeatures.length === 0}
            data-testid="button-clear"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            disabled={placedFeatures.length === 0 || isDownloading}
            data-testid="button-download-canvas"
          >
            <Download className="h-4 w-4 mr-2" />
            {isDownloading ? "..." : "Download"}
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handleSave}
            disabled={placedFeatures.length === 0}
            data-testid="button-save-canvas"
          >
            <Save className="h-4 w-4 mr-2" />
            Save
          </Button>
        </div>
      </div>

      <div className="flex-1 p-4 min-h-0 overflow-hidden">
        <div
          ref={canvasRef}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={handleCanvasMouseUp}
          className="relative w-full h-full border-2 border-dashed rounded-md flex items-center justify-center bg-white dark:bg-gray-100 overflow-hidden"
          data-testid="canvas-drop-zone"
        >
          {placedFeatures.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Drag features from the library to build your sketch
            </p>
          ) : (
            <div className="absolute inset-0">
              {placedFeatures.map((feature) => (
                <div
                  key={feature.id}
                  onMouseDown={(e) => handleFeatureMouseDown(e, feature.id)}
                  onWheel={(e) => handleWheel(e, feature.id)}
                  className={`absolute cursor-move select-none transition-shadow ${
                    selectedFeature === feature.id ? "ring-2 ring-primary shadow-lg" : ""
                  } ${isDragging === feature.id ? "opacity-80" : ""}`}
                  style={{
                    left: `${feature.x}px`,
                    top: `${feature.y}px`,
                    transform: `translate(-50%, -50%) rotate(${feature.rotation}deg) scale(${feature.scale})`,
                  }}
                  data-testid={`placed-feature-${feature.id}`}
                >
                  <img
                    src={feature.imageUrl}
                    alt={feature.name}
                    className="w-auto h-auto max-w-[200px] max-h-[200px] object-contain rounded pointer-events-none"
                    draggable={false}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {placedFeatures.length > 0 && (
        <div className="border-t shrink-0 max-h-40 overflow-y-auto">
          <div className="p-2">
            <div className="flex flex-wrap gap-1">
              {placedFeatures.map((feature, index) => (
                <Button
                  key={feature.id}
                  variant={selectedFeature === feature.id ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setSelectedFeature(feature.id)}
                  data-testid={`layer-${feature.id}`}
                >
                  {index + 1}. {feature.name}
                </Button>
              ))}
            </div>
          </div>
          
          {selectedFeature && (
            <div className="px-3 pb-2 pt-1 border-t bg-muted/20">
              <div className="flex items-center gap-2">
                <ZoomOut className="h-3 w-3 text-muted-foreground shrink-0" />
                <Slider
                  value={[placedFeatures.find(f => f.id === selectedFeature)?.scale || 1]}
                  onValueChange={handleScaleChange}
                  min={0.5}
                  max={3}
                  step={0.1}
                  className="flex-1"
                  data-testid="slider-resize"
                />
                <ZoomIn className="h-3 w-3 text-muted-foreground shrink-0" />
                <span className="text-xs text-muted-foreground min-w-10 text-right" data-testid="text-scale-value">
                  {((placedFeatures.find(f => f.id === selectedFeature)?.scale || 1) * 100).toFixed(0)}%
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleDeleteSelected}
                  data-testid="button-delete-selected"
                  className="h-7 w-7"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
