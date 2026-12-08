import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Upload, Trash2, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { DatasetImage } from "@shared/schema";

const categories = [
  { value: "eyes", label: "Eyes" },
  { value: "nose", label: "Nose" },
  { value: "mouth", label: "Mouth" },
  { value: "face", label: "Face Shape" },
  { value: "hair", label: "Hair" },
];

export function DatasetManager() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("eyes");
  const [file, setFile] = useState<File | null>(null);

  const { data: images = [] } = useQuery<DatasetImage[]>({
    queryKey: ["/api/dataset"],
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("No file selected");

      const formData = new FormData();
      formData.append("image", file);
      formData.append("name", name);
      formData.append("category", category);

      const response = await fetch("/api/dataset/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Upload failed");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dataset"] });
      toast({
        title: "Image Uploaded",
        description: "Dataset image has been added successfully.",
      });
      setName("");
      setFile(null);
      setOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/dataset/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dataset"] });
      toast({
        title: "Image Deleted",
        description: "Dataset image has been removed.",
      });
    },
  });

  const importSamplesMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/dataset/import-samples");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dataset"] });
      toast({
        title: "Samples Imported",
        description: "Sample facial feature datasets have been imported successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Import Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    uploadMutation.mutate();
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between gap-2 flex-shrink-0 mb-6">
        <div>
          <h3 className="text-xl font-bold tracking-tight">Dataset Images</h3>
          <p className="text-sm text-muted-foreground mt-1">{images.length} facial features in your library</p>
        </div>
        <div className="flex gap-2">
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => importSamplesMutation.mutate()}
            disabled={importSamplesMutation.isPending}
            className="shadow-sm"
            data-testid="button-import-samples"
          >
            <Download className="h-4 w-4 mr-2" />
            {importSamplesMutation.isPending ? "Importing..." : "Import Samples"}
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="shadow-sm" data-testid="button-upload-dataset">
                <Upload className="h-4 w-4 mr-2" />
                Upload
              </Button>
            </DialogTrigger>
          <DialogContent className="shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-lg">Upload Dataset Image</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  data-testid="input-dataset-name"
                />
              </div>
              <div>
                <Label htmlFor="category">Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="category" data-testid="select-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="file">Image File</Label>
                <Input
                  id="file"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  required
                  data-testid="input-dataset-file"
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={uploadMutation.isPending}
                data-testid="button-submit-dataset"
              >
                {uploadMutation.isPending ? "Uploading..." : "Upload"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      <div className="flex-1 overflow-auto min-h-0 border rounded-lg p-4 bg-gradient-to-b from-muted/10 to-muted/30">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {images.map((image) => (
            <Card key={image.id} className="p-3 space-y-2 hover-elevate transition-all duration-300 group" data-testid={`card-dataset-${image.id}`}>
              <div className="bg-white dark:bg-gray-100 rounded-md p-2">
                <img
                  src={image.imageUrl}
                  alt={image.name}
                  className="w-full h-20 object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-1">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold truncate">{image.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{image.category}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                  onClick={() => deleteMutation.mutate(image.id)}
                  data-testid={`button-delete-${image.id}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
