import { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  const [preview, setPreview] = useState(null);
  const [finalUrl, setFinalUrl] = useState(null);
  const [lensVisible, setLensVisible] = useState(false);
  const [lensPos, setLensPos] = useState({ x: 0, y: 0 });
  const [croppedUrl, setCroppedUrl] = useState(null);

  const canvasRef = useRef(null);
  const tempCanvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const DISPLAY_SIZE = 600;
  const STRIP_WIDTH = 15;
  const STRIP_HEIGHT = 15;
  const LENS_RADIUS = 75;

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (preview) URL.revokeObjectURL(preview);
    const url = URL.createObjectURL(file);
    setPreview(url);
    setFinalUrl(null);
    setCroppedUrl(null);
    e.target.value = '';
  };

  const handleClose = () => {
    setFinalUrl(null);
    setPreview(null);
    setCroppedUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    let x = e.clientX - rect.left;
    let y = e.clientY - rect.top;

    setLensPos({ x, y });
  };

  const handleMouseEnter = () => setLensVisible(true);
  const handleMouseLeave = () => setLensVisible(false);

  const reorderOutsideIn = (arr) => {
    const reordered = [];
    let left = 0,
      right = arr.length - 1;
    while (left <= right) {
      if (left === right) reordered.push(arr[left]);
      else {
        reordered.push(arr[left]);
        reordered.push(arr[right]);
      }
      left++;
      right--;
    }
    return reordered;
  };

  useEffect(() => {
    if (!preview) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = preview;

    img.onload = () => {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.width = DISPLAY_SIZE;
      canvas.height = DISPLAY_SIZE;

      const srcSquare = Math.min(img.width, img.height);
      const sx = Math.floor((img.width - srcSquare) / 2);
      const sy = Math.floor((img.height - srcSquare) / 2);

      const cropCanvas = document.createElement('canvas');
      cropCanvas.width = srcSquare;
      cropCanvas.height = srcSquare;
      const cropCtx = cropCanvas.getContext('2d');
      cropCtx.drawImage(
        img,
        sx,
        sy,
        srcSquare,
        srcSquare,
        0,
        0,
        srcSquare,
        srcSquare
      );
      setCroppedUrl(cropCanvas.toDataURL('image/png'));

      const q = DISPLAY_SIZE / 2;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.drawImage(img, sx, sy, srcSquare, srcSquare, 0, 0, q, q);

      ctx.save();
      ctx.translate(q + q / 2, q / 2);
      ctx.scale(-1, 1);
      ctx.drawImage(
        img,
        sx,
        sy,
        srcSquare,
        srcSquare,
        -q / 2,
        -q / 2,
        q,
        q
      );
      ctx.restore();

      ctx.save();
      ctx.translate(q / 2, q + q / 2);
      ctx.scale(1, -1);
      ctx.drawImage(
        img,
        sx,
        sy,
        srcSquare,
        srcSquare,
        -q / 2,
        -q / 2,
        q,
        q
      );
      ctx.restore();

      ctx.save();
      ctx.translate(q + q / 2, q + q / 2);
      ctx.scale(-1, -1);
      ctx.drawImage(
        img,
        sx,
        sy,
        srcSquare,
        srcSquare,
        -q / 2,
        -q / 2,
        q,
        q
      );
      ctx.restore();

      const stripsArr = [];
      for (let x = 0; x < DISPLAY_SIZE; x += STRIP_WIDTH) {
        stripsArr.push({
          left: x,
          width: Math.min(STRIP_WIDTH, DISPLAY_SIZE - x),
        });
      }
      const verticalReordered = reorderOutsideIn(stripsArr);

      const tempCanvas = tempCanvasRef.current;
      const tempCtx = tempCanvas.getContext('2d');
      tempCanvas.width = DISPLAY_SIZE;
      tempCanvas.height = DISPLAY_SIZE;

      verticalReordered.forEach((strip, i) => {
        tempCtx.drawImage(
          canvas,
          strip.left,
          0,
          strip.width,
          DISPLAY_SIZE,
          i * STRIP_WIDTH,
          0,
          strip.width,
          DISPLAY_SIZE
        );
      });

      const stripsArr2 = [];
      for (let y = 0; y < DISPLAY_SIZE; y += STRIP_HEIGHT) {
        stripsArr2.push({
          top: y,
          height: Math.min(STRIP_HEIGHT, DISPLAY_SIZE - y),
        });
      }
      const horizontalReordered = reorderOutsideIn(stripsArr2);

      const finalCanvas = document.createElement('canvas');
      const finalCtx = finalCanvas.getContext('2d');
      finalCanvas.width = DISPLAY_SIZE;
      finalCanvas.height = DISPLAY_SIZE;

      horizontalReordered.forEach((strip, i) => {
        finalCtx.drawImage(
          tempCanvas,
          0,
          strip.top,
          DISPLAY_SIZE,
          strip.height,
          0,
          i * STRIP_HEIGHT,
          DISPLAY_SIZE,
          strip.height
        );
      });

      const imgData = finalCtx.getImageData(
        0,
        0,
        DISPLAY_SIZE,
        DISPLAY_SIZE
      );
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
        data[i] = avg;
        data[i + 1] = avg;
        data[i + 2] = avg;
      }
      finalCtx.putImageData(imgData, 0, 0);

      setFinalUrl(finalCanvas.toDataURL('image/png', 1.0));
    };
  }, [preview]);

  return (
    <div className="app-container">
      <div className="glow-big"></div>
      <div className="glow-small"></div>
      <div className="glow-cream-big"></div>
      <div className="glow-cream-small"></div>
      <div className="grain"></div>

      <div className="content">
        <p className="title">MonoMorph</p>
        <div className="button-group">
          {/* Apply .btn-glass here */}
          <label
            className="btn btn-glass roboto"
            htmlFor="file-upload"
          >
            Upload Image
          </label>
          <input
            ref={fileInputRef}
            id="file-upload"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            style={{ display: 'none' }}
          />
          {finalUrl && (
            <>
              {/* Apply .btn-glass here (keep icon-btn) */}
              <a
                href={finalUrl}
                download="monomorph.png"
                className="btn icon-btn btn-glass"
              >
                <img
                  width="24"
                  height="24"
                  src="https://img.icons8.com/pastel-glyph/64/download--v1.png"
                  alt="download"
                />
              </a>
              {/* Apply .btn-glass-red here */}
              <button
                onClick={handleClose}
                className="btn btn-glass-red"
              >
                <img
                  width="24"
                  height="24"
                  src="https://img.icons8.com/material-rounded/ffffff/24/delete-sign.png"
                  alt="delete"
                />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="preview">
        {finalUrl && (
          <div className="border-container">
            <div
              className={`preview-box ${
                lensVisible ? 'hide-cursor' : ''
              }`}
              onMouseMove={handleMouseMove}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <img src={finalUrl} alt="final" />
              {preview && lensVisible && croppedUrl && (
                <div
                  className="lens"
                  style={{
                    left: `${lensPos.x - LENS_RADIUS}px`,
                    top: `${lensPos.y - LENS_RADIUS}px`,
                    backgroundImage: `url(${croppedUrl})`,
                    backgroundSize: `${DISPLAY_SIZE}px ${DISPLAY_SIZE}px`,
                    backgroundPosition: `-${
                      lensPos.x - LENS_RADIUS
                    }px -${lensPos.y - LENS_RADIUS}px`,
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
      <canvas ref={tempCanvasRef} style={{ display: 'none' }} />
    </div>
  );
}

export default App;
