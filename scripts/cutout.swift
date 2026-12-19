// Cuts the person out of a picture with the Vision framework of macOS: swift scripts/cutout.swift in.jpg out.png
import AppKit
import CoreImage
import Vision

let paths = CommandLine.arguments
let handler = VNImageRequestHandler(url: URL(fileURLWithPath: paths[1]))
let request = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([request])
guard let found = request.results?.first else { fatalError("Nothing found in " + paths[1]) }
let buffer = try found.generateMaskedImage(ofInstances: found.allInstances, from: handler, croppedToInstancesExtent: false)
let image = CIImage(cvPixelBuffer: buffer)
try CIContext().writePNGRepresentation(of: image, to: URL(fileURLWithPath: paths[2]), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
