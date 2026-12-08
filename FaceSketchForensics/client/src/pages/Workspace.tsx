import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FeatureLibrary } from "@/components/FeatureLibrary";
import { SketchCanvas } from "@/components/SketchCanvas";
import { DatasetManager } from "@/components/DatasetManager";
import { Recognition } from "@/components/Recognition";
import { SketchGallery } from "@/components/SketchGallery";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScanFace, LogOut, FolderOpen, Images, Settings } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ProfileSettings } from "@/components/ProfileSettings";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Sketch } from "@shared/schema";

export default function Workspace() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [loadDialogOpen, setLoadDialogOpen] = useState(false);
  const [profileSettingsOpen, setProfileSettingsOpen] = useState(false);
  const [sketchName, setSketchName] = useState("");
  const [currentFeatures, setCurrentFeatures] = useState<any[]>([]);
  const [loadedSketchId, setLoadedSketchId] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: sketches = [] } = useQuery<Sketch[]>({
    queryKey: ["/api/sketches"],
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (loadedSketchId) {
        return await apiRequest("PUT", `/api/sketches/${loadedSketchId}`, {
          name: sketchName,
          features: currentFeatures,
        });
      } else {
        return await apiRequest("POST", "/api/sketches", {
          name: sketchName,
          features: currentFeatures,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sketches"] });
      toast({
        title: "Sketch Saved",
        description: `"${sketchName}" has been saved successfully.`,
      });
      setSaveDialogOpen(false);
      setSketchName("");
    },
    onError: (error: Error) => {
      toast({
        title: "Save Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const handleSaveSketch = (features: any[]) => {
    setCurrentFeatures(features);
    if (!loadedSketchId) {
      setSaveDialogOpen(true);
    } else {
      saveMutation.mutate();
    }
  };

  const handleLoadSketch = (sketch: Sketch) => {
    setCurrentFeatures(sketch.features as any[]);
    setLoadedSketchId(sketch.id);
    setSketchName(sketch.name);
    setLoadDialogOpen(false);
    toast({
      title: "Sketch Loaded",
      description: `"${sketch.name}" has been loaded.`,
    });
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const userInitials = user?.firstName && user?.lastName
    ? `${user.firstName[0]}${user.lastName[0]}`
    : user?.email?.[0]?.toUpperCase() || "U";

  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="h-16 border-b flex items-center justify-between px-6 bg-card/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
            <ScanFace className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Forensic Sketch Builder</h1>
            <p className="text-xs text-muted-foreground">
              {user?.email || "Workspace"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLoadDialogOpen(true)}
            data-testid="button-load-sketch"
            className="shadow-sm"
          >
            <FolderOpen className="h-4 w-4 mr-2" />
            Load
          </Button>
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full" data-testid="button-user-menu">
                <Avatar className="h-8 w-8 ring-2 ring-border">
                  <AvatarImage src={user?.profileImageUrl || undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary font-semibold">{userInitials}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 shadow-lg">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">{user?.firstName} {user?.lastName}</p>
                  <p className="text-xs text-muted-foreground">{user?.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setProfileSettingsOpen(true)} data-testid="button-profile-settings">
                <Settings className="h-4 w-4 mr-2" />
                Profile Settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive" data-testid="button-logout">
                <LogOut className="h-4 w-4 mr-2" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <Tabs defaultValue="sketch" className="flex-1 flex flex-col">
          <TabsList className="w-full justify-start rounded-none border-b bg-muted/30 px-6 h-12">
            <TabsTrigger value="sketch" className="data-[state=active]:bg-background data-[state=active]:shadow-sm" data-testid="tab-sketch">
              Sketch Builder
            </TabsTrigger>
            <TabsTrigger value="gallery" className="data-[state=active]:bg-background data-[state=active]:shadow-sm" data-testid="tab-gallery">
              <Images className="h-4 w-4 mr-2" />
              My Sketches
            </TabsTrigger>
            <TabsTrigger value="dataset" className="data-[state=active]:bg-background data-[state=active]:shadow-sm" data-testid="tab-dataset">
              Dataset Manager
            </TabsTrigger>
            <TabsTrigger value="recognition" className="data-[state=active]:bg-background data-[state=active]:shadow-sm" data-testid="tab-recognition">
              Recognition
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sketch" className="flex-1 flex overflow-hidden !mt-0 !pt-0">
            <div className="w-64 shrink-0 border-r overflow-hidden">
              <FeatureLibrary />
            </div>
            <div className="flex-1 min-w-0 overflow-hidden">
              <SketchCanvas
                onSaveSketch={handleSaveSketch}
                initialFeatures={currentFeatures}
              />
            </div>
          </TabsContent>

          <TabsContent value="gallery" className="flex-1 overflow-auto !mt-0 !pt-0">
            <SketchGallery onLoadSketch={handleLoadSketch} />
          </TabsContent>

          <TabsContent value="dataset" className="flex-1 overflow-auto !mt-0 p-4 !pt-4">
            <div className="max-w-5xl mx-auto h-full">
              <DatasetManager />
            </div>
          </TabsContent>

          <TabsContent value="recognition" className="flex-1 overflow-auto !mt-0 !pt-0">
            <Recognition />
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Sketch</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveSubmit} className="space-y-4">
            <div>
              <Label htmlFor="sketch-name">Sketch Name</Label>
              <Input
                id="sketch-name"
                value={sketchName}
                onChange={(e) => setSketchName(e.target.value)}
                placeholder="e.g., Suspect #1"
                required
                data-testid="input-sketch-name"
              />
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={saveMutation.isPending}
              data-testid="button-submit-sketch"
            >
              {saveMutation.isPending ? "Saving..." : "Save Sketch"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={loadDialogOpen} onOpenChange={setLoadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Load Sketch</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {sketches.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No saved sketches found.
              </p>
            ) : (
              sketches.map((sketch) => (
                <Button
                  key={sketch.id}
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleLoadSketch(sketch)}
                  data-testid={`button-load-${sketch.id}`}
                >
                  <div className="text-left">
                    <p className="font-medium">{sketch.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(sketch.createdAt!).toLocaleDateString()}
                    </p>
                  </div>
                </Button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ProfileSettings
        open={profileSettingsOpen}
        onOpenChange={setProfileSettingsOpen}
        user={user}
      />
    </div>
  );
}
