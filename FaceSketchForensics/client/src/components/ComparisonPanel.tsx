import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Upload, FileImage } from "lucide-react";
import { Input } from "@/components/ui/input";

interface ComparisonResult {
  id: string;
  name: string;
  confidence: number;
  imageUrl?: string;
}

export function ComparisonPanel() {
  const [results, setResults] = useState<ComparisonResult[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const mockResults: ComparisonResult[] = [
    { id: "1", name: "Reference Image A", confidence: 87 },
    { id: "2", name: "Reference Image B", confidence: 72 },
    { id: "3", name: "Reference Image C", confidence: 65 },
  ];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      console.log("File selected:", file.name);
    }
  };

  const handleCompare = () => {
    setResults(mockResults);
    console.log("Comparison started");
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return "bg-chart-2";
    if (confidence >= 60) return "bg-chart-3";
    return "bg-chart-5";
  };

  return (
    <div className="h-full flex flex-col bg-card border-l">
      <div className="p-4 border-b">
        <h2 className="text-sm font-semibold uppercase tracking-wide mb-3 text-muted-foreground">
          Comparison Results
        </h2>
        <div className="space-y-3">
          <div>
            <Input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="text-sm"
              data-testid="input-reference-upload"
            />
          </div>
          <Button
            onClick={handleCompare}
            className="w-full"
            disabled={!selectedFile}
            data-testid="button-compare"
          >
            <Upload className="h-4 w-4 mr-2" />
            Compare Sketch
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {results.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <FileImage className="h-12 w-12 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">
              Upload a reference image and click Compare to see results
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {results.map((result) => (
              <Card key={result.id} className="p-4 hover-elevate" data-testid={`result-${result.id}`}>
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <h3 className="font-medium mb-1">{result.name}</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Confidence</span>
                        <span className="font-semibold">{result.confidence}%</span>
                      </div>
                      <Progress
                        value={result.confidence}
                        className="h-2"
                        data-testid={`progress-${result.id}`}
                      />
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        data-testid={`button-details-${result.id}`}
                      >
                        View Details
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        data-testid={`button-export-${result.id}`}
                      >
                        Export
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
