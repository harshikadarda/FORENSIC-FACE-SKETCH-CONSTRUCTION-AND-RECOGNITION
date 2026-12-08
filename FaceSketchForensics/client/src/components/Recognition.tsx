import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Loader2, Upload, Image, X, Camera } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Sketch } from "@shared/schema";

interface SearchResult {
  sketch: Sketch;
  similarityScore: number;
}

function getMatchQuality(score: number): { label: string; color: string } {
  if (score >= 80) return { label: "High Match", color: "bg-green-500" };
  if (score >= 60) return { label: "Good Match", color: "bg-blue-500" };
  if (score >= 40) return { label: "Moderate Match", color: "bg-yellow-500" };
  return { label: "Low Match", color: "bg-gray-500" };
}

export function Recognition() {
  const { toast } = useToast();
  const [selectedSketchId, setSelectedSketchId] = useState<string>("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [photoResults, setPhotoResults] = useState<SearchResult[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: sketches = [], isLoading: sketchesLoading } = useQuery<Sketch[]>({
    queryKey: ["/api/sketches"],
  });

  const processMutation = useMutation({
    mutationFn: async (sketchId: string) => {
      const res = await apiRequest("POST", "/api/recognition/process", { sketchId });
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Processing Complete",
        description: "Sketch has been processed for matching",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Processing Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const searchMutation = useMutation({
    mutationFn: async (sketchId: string) => {
      const res = await apiRequest("POST", "/api/recognition/search", { sketchId });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setSearchResults(data.results || []);
      toast({
        title: "Search Complete",
        description: `Found ${data.total || 0} similar sketches`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Search Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const photoCompareMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('photo', file);
      
      const res = await fetch('/api/recognition/compare-photo', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to compare photo');
      }
      
      return await res.json();
    },
    onSuccess: (data: any) => {
      setPhotoResults(data.results || []);
      toast({
        title: "Comparison Complete",
        description: `Found ${data.total || 0} matching sketches`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Comparison Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSearch = async () => {
    if (!selectedSketchId) {
      toast({
        title: "No Sketch Selected",
        description: "Please select a sketch to search",
        variant: "destructive",
      });
      return;
    }

    await processMutation.mutateAsync(selectedSketchId);
    await searchMutation.mutateAsync(selectedSketchId);
  };

  const handlePhotoSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setPhotoResults([]);
    }
  };

  const handleRemovePhoto = () => {
    setSelectedPhoto(null);
    setPhotoPreview(null);
    setPhotoResults([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handlePhotoCompare = async () => {
    if (!selectedPhoto) {
      toast({
        title: "No Photo Selected",
        description: "Please upload a photo to compare",
        variant: "destructive",
      });
      return;
    }

    await photoCompareMutation.mutateAsync(selectedPhoto);
  };

  const isSearchLoading = processMutation.isPending || searchMutation.isPending;
  const isPhotoLoading = photoCompareMutation.isPending;

  const renderResults = (results: SearchResult[], testIdPrefix: string) => (
    <div className="mt-8">
      <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
        <div className="h-2 w-2 rounded-full bg-primary"></div>
        Matching Results ({results.length})
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {results.map((result, index) => {
          const matchQuality = getMatchQuality(result.similarityScore);
          return (
            <Card key={result.sketch.id} className="hover-elevate transition-all duration-300 hover:shadow-md" data-testid={`${testIdPrefix}-${index}`}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">{result.sketch.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Match Accuracy</span>
                    <Badge 
                      className={`${matchQuality.color} text-white shadow-sm`}
                      data-testid={`${testIdPrefix}-percentage-${index}`}
                    >
                      {result.similarityScore}%
                    </Badge>
                  </div>
                  <Progress value={result.similarityScore} className="h-2.5" />
                  <p className="text-xs text-muted-foreground text-center font-medium">
                    {matchQuality.label}
                  </p>
                </div>
                <div className="pt-2 border-t">
                  <p className="text-sm text-muted-foreground">
                    Created: {result.sketch.createdAt ? new Date(result.sketch.createdAt).toLocaleDateString() : "Unknown"}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col p-6 bg-gradient-to-b from-background to-muted/20">
      <div className="max-w-4xl mx-auto w-full flex-1 overflow-auto">
        <Card className="shadow-lg border-border/50">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Camera className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-xl">Face Recognition & Matching</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Compare photos or sketches to find matching faces using AI analysis
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="photo" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="photo" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground" data-testid="tab-photo-upload">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Photo
                </TabsTrigger>
                <TabsTrigger value="sketch" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground" data-testid="tab-sketch-compare">
                  <Search className="h-4 w-4 mr-2" />
                  Compare Sketches
                </TabsTrigger>
              </TabsList>

              <TabsContent value="photo" className="space-y-4 mt-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-base font-semibold">Upload a Photo</Label>
                    <p className="text-sm text-muted-foreground">
                      Upload a face photo to find matching sketches in your collection
                    </p>
                  </div>

                  {!photoPreview ? (
                    <div 
                      className="border-2 border-dashed rounded-xl p-10 text-center hover:border-primary/50 hover:bg-primary/5 cursor-pointer transition-all duration-300"
                      onClick={() => fileInputRef.current?.click()}
                      data-testid="photo-drop-zone"
                    >
                      <div className="h-16 w-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                        <Image className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <p className="text-muted-foreground mb-2 font-medium">
                        Click to upload a photo
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Supports JPG, PNG, GIF (max 10MB)
                      </p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/gif"
                        onChange={handlePhotoSelect}
                        className="hidden"
                        data-testid="input-photo-file"
                      />
                    </div>
                  ) : (
                    <div className="relative border rounded-xl p-4 bg-muted/30">
                      <div className="flex items-start gap-4">
                        <div className="relative">
                          <img
                            src={photoPreview}
                            alt="Selected photo"
                            className="w-32 h-32 object-cover rounded-lg shadow-md"
                            data-testid="photo-preview"
                          />
                          <Button
                            size="icon"
                            variant="destructive"
                            className="absolute -top-2 -right-2 h-6 w-6"
                            onClick={handleRemovePhoto}
                            data-testid="button-remove-photo"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{selectedPhoto?.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {selectedPhoto && (selectedPhoto.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <Button
                    onClick={handlePhotoCompare}
                    disabled={!selectedPhoto || isPhotoLoading}
                    className="w-full"
                    data-testid="button-compare-photo"
                  >
                    {isPhotoLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Analyzing Photo...
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4 mr-2" />
                        Find Matching Sketches
                      </>
                    )}
                  </Button>

                  {sketches.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-2">
                      Note: Create and save sketches in the Sketch Builder first to compare against.
                    </p>
                  )}
                </div>

                {photoResults.length > 0 && renderResults(photoResults, "photo-result")}
                
                {photoResults.length === 0 && selectedPhoto && !isPhotoLoading && photoCompareMutation.isSuccess && (
                  <Card className="mt-6">
                    <CardContent className="py-8 text-center">
                      <p className="text-muted-foreground">
                        No matching sketches found. Try creating more sketches to improve matching accuracy.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="sketch" className="space-y-4 mt-4">
                {sketchesLoading ? (
                  <div className="py-8 text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                    <p className="text-sm text-muted-foreground mt-2">Loading sketches...</p>
                  </div>
                ) : sketches.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-muted-foreground">
                      No saved sketches found. Create and save a sketch in the Sketch Builder tab first.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="sketch-select">Select a Saved Sketch</Label>
                      <p className="text-sm text-muted-foreground">
                        Choose a sketch to find similar sketches in your collection
                      </p>
                      <Select value={selectedSketchId} onValueChange={setSelectedSketchId}>
                        <SelectTrigger id="sketch-select" data-testid="select-sketch">
                          <SelectValue placeholder="Choose a sketch to analyze..." />
                        </SelectTrigger>
                        <SelectContent>
                          {sketches.map((sketch) => (
                            <SelectItem key={sketch.id} value={sketch.id}>
                              {sketch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      onClick={handleSearch}
                      disabled={!selectedSketchId || isSearchLoading}
                      className="w-full"
                      data-testid="button-search-similar"
                    >
                      {isSearchLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Search className="h-4 w-4 mr-2" />
                          Find Similar Sketches
                        </>
                      )}
                    </Button>
                  </>
                )}

                {searchResults.length > 0 && renderResults(searchResults, "sketch-result")}

                {searchResults.length === 0 && selectedSketchId && !isSearchLoading && searchMutation.isSuccess && (
                  <Card className="mt-6">
                    <CardContent className="py-8 text-center">
                      <p className="text-muted-foreground">
                        No similar sketches found. Try creating more sketches to build your database.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
