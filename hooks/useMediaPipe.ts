import { useEffect, useState } from 'react';

export const useMediaPipe = () => {
  const [imageSegmenter, setImageSegmenter] = useState<any>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadMediaPipe = async () => {
      try {
        // Dynamic import from the importmap
        const { ImageSegmenter, FilesetResolver } = await import("@mediapipe/tasks-vision");

        const visionGen = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );

        const segmenter = await ImageSegmenter.createFromOptions(visionGen, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          outputCategoryMask: true,
          outputConfidenceMasks: false
        });

        setImageSegmenter(segmenter);
        setIsLoaded(true);
      } catch (err: any) {
        console.error("MediaPipe Load Error:", err);
        setError(err.message || "Failed to load segmentation model.");
      }
    };

    loadMediaPipe();
  }, []);

  return { imageSegmenter, isLoaded, error };
};