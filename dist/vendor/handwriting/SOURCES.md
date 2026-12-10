# Single-line handwriting recognition

The English PP-OCRv5 mobile recognizer and its character dictionary were published by PaddlePaddle under the Apache License 2.0. The weights are unmodified. The character table was extracted from `PostProcess.character_dict` in the upstream inference configuration, with the CTC blank and trailing space included in decoding order. [Pinned model and configuration](https://huggingface.co/PaddlePaddle/en_PP-OCRv5_mobile_rec_onnx/tree/3fafbc3b5dcf93dd72add9f48368be8a3a2cd33b) · [PaddleOCR license](./PaddleOCR-LICENSE.txt)

Model SHA-256 `b5f833dfc5d0eb71da397b4efa06ebeee9b431b690a47d6af40d77d8eabc557f`

The three `ort*` files come from Microsoft's onnxruntime-web 1.22.0 package. GaltiCoach uses its WebAssembly CPU execution provider with one thread in a dedicated worker. [Pinned release](https://github.com/microsoft/onnxruntime/tree/v1.22.0) · [MIT license](./ONNXRuntime-LICENSE.txt) · [Third-party notices](./ONNXRuntime-ThirdPartyNotices.txt)
