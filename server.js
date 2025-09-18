// // import express from "express";
// // import cors from "cors";
// // import fetch from "node-fetch";
// // import QRCode from "qrcode";
// // import dotenv from "dotenv";

// // dotenv.config();

// // const app = express();
// // app.use(cors());
// // app.use(express.json());

// // const PORT = 5000;

// // // ========== HuggingFace AI QR Generator ==========
// // app.post("/api/generate-ai-qr", async (req, res) => {
// //   try {
// //     const { url, prompt } = req.body;

// //     // Build Hugging Face API URL dynamically
// //     const hfUrl = `https://api-inference.huggingface.co/models/${process.env.HF_MODEL}`;

// //     const response = await fetch(hfUrl, {
// //       method: "POST",
// //       headers: {
// //         Authorization: `Bearer ${process.env.HF_API_KEY}`,
// //         "Content-Type": "application/json",
// //       },
// //       body: JSON.stringify({
// //         inputs: `${prompt}, futuristic 3D QR code design, scannable, with embedded content: ${url}`,
// //       }),
// //     });

// //     if (!response.ok) {
// //       const error = await response.text();
// //       console.error("HF API error:", error);
// //       return res.status(response.status).json({ error });
// //     }

// //     // HF returns an image (binary), not JSON
// //     const buffer = await response.arrayBuffer();
// //     const base64Image = Buffer.from(buffer).toString("base64");
// //     const imageUrl = `data:image/png;base64,${base64Image}`;

// //     res.json({ imageUrl });
// //   } catch (error) {
// //     console.error("Backend error:", error);
// //     res.status(500).json({ error: "Something went wrong" });
// //   }
// // });

// // // ========== Basic QR Generator ==========
// // app.post("/api/generate-basic-qr", async (req, res) => {
// //   try {
// //     const { url } = req.body;
// //     const qrImageUrl = await QRCode.toDataURL(url);
// //     res.json({ qrImageUrl });
// //   } catch (error) {
// //     console.error("Basic QR error:", error);
// //     res.status(500).json({ error: "QR generation failed" });
// //   }
// // });

// // // ========== Server ==========
// // app.listen(PORT, () =>
// //   console.log(`✅ Backend running on http://localhost:${PORT}`)
// // );

// import express from "express";
// import cors from "cors";
// import fetch from "node-fetch";
// import QRCode from "qrcode";
// import dotenv from "dotenv";
// import FormData from "form-data";
// import sharp from "sharp"; // <-- add this

// dotenv.config();

// const app = express();
// app.use(cors());
// app.use(express.json());

// const PORT = 5000;

// app.post("/api/generate-ai-qr", async (req, res) => {
//   try {
//     const { url, prompt } = req.body;

//     // 1. Generate base QR (high error correction)
//     const qrBuffer = await QRCode.toBuffer(url, {
//       type: "png",
//       errorCorrectionLevel: "H",
//       margin: 1,
//     });

//     // 2. Send QR + prompt to Hugging Face
//     const hfUrl = `https://api-inference.huggingface.co/models/DionTimmer/controlnet_qrcode-control_v1p_sd15`;

//     const formData = new FormData();
//     formData.append(
//       "inputs",
//       JSON.stringify({
//         prompt: prompt || "futuristic QR code, clean, high contrast",
//         negative_prompt: "blurry, distorted, broken, unscannable",
//         controlnet_conditioning_scale: 1.5,
//         num_inference_steps: 25,
//       })
//     );
//     formData.append("image", qrBuffer, { filename: "qr.png", contentType: "image/png" });

//     const response = await fetch(hfUrl, {
//       method: "POST",
//       headers: { Authorization: `Bearer ${process.env.HF_API_KEY}` },
//       body: formData,
//     });

//     if (!response.ok) {
//       const error = await response.text();
//       console.error("HF API error:", error);
//       return res.status(response.status).json({ error });
//     }

//     const aiBuffer = Buffer.from(await response.arrayBuffer());

//     // 3. Blend AI output with original QR
//     const blended = await sharp(aiBuffer)
//       .composite([
//         {
//           input: qrBuffer,
//           blend: "multiply", // keeps structure, still visible
//           opacity: 0.35,     // adjust until scannable
//         },
//       ])
//       .png()
//       .toBuffer();

//     const base64Image = blended.toString("base64");
//     const imageUrl = `data:image/png;base64,${base64Image}`;

//     res.json({ imageUrl });
//   } catch (error) {
//     console.error("Backend error:", error);
//     res.status(500).json({ error: "Something went wrong" });
//   }
// });

// app.listen(PORT, () =>
//   console.log(`✅ Backend running on http://localhost:${PORT}`)
// );


import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import QRCode from "qrcode";
import FormData from "form-data";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// ========== HuggingFace AI QR Generator ==========
app.post("/api/generate-ai-qr", async (req, res) => {
  try {
    const { url, prompt } = req.body;

    // Step 1: Generate base QR
    const baseQR = await QRCode.toDataURL(url);
    const base64Data = baseQR.replace(/^data:image\/png;base64,/, "");
    const qrBuffer = Buffer.from(base64Data, "base64");

    // Step 2: Send to HuggingFace ControlNet QR model
    const hfUrl = "https://api-inference.huggingface.co/models/DionTimmer/controlnet_qrcode-control_v1p_sd15";

    const form = new FormData();
    form.append("init_image", qrBuffer, { filename: "qr.png" });
    form.append("prompt", prompt);

    const response = await fetch(hfUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.HF_API_KEY}`,
      },
      body: form,
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("HF API error:", error);
      return res.status(response.status).json({ error });
    }

    const buffer = await response.arrayBuffer();
    const base64Image = Buffer.from(buffer).toString("base64");
    const imageUrl = `data:image/png;base64,${base64Image}`;

    res.json({ imageUrl });
  } catch (error) {
    console.error("Backend error:", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// ========== Basic QR Generator ==========
app.post("/api/generate-basic-qr", async (req, res) => {
  try {
    const { url } = req.body;
    const qrImageUrl = await QRCode.toDataURL(url);
    res.json({ qrImageUrl });
  } catch (error) {
    console.error("Basic QR error:", error);
    res.status(500).json({ error: "QR generation failed" });
  }
});

export default app;

