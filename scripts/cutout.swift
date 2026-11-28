// Subject cut-out using Apple's on-device Vision framework (the same model behind "Copy Subject"
// in Photos). Nothing is uploaded anywhere. Needs macOS 14 or newer.
//
// Usage: swiftc -O scripts/cutout.swift -o /tmp/cutout && /tmp/cutout <input> <output.png>
//
// Writes a full-size RGBA PNG: the subject with a transparent background. Every person or object
// Vision detects as foreground is kept. Exit code 2 means nothing was detected.

import CoreImage
import Foundation
import Vision

guard CommandLine.arguments.count == 3 else {
    FileHandle.standardError.write(Data("usage: cutout <input> <output.png>\n".utf8))
    exit(64)
}

let input = URL(fileURLWithPath: CommandLine.arguments[1])
let output = URL(fileURLWithPath: CommandLine.arguments[2])

do {
    let handler = VNImageRequestHandler(url: input, options: [:])
    let request = VNGenerateForegroundInstanceMaskRequest()
    try handler.perform([request])

    guard let result = request.results?.first, !result.allInstances.isEmpty else {
        FileHandle.standardError.write(Data("no subject detected in \(input.lastPathComponent)\n".utf8))
        exit(2)
    }

    let masked = try result.generateMaskedImage(
        ofInstances: result.allInstances,
        from: handler,
        croppedToInstancesExtent: false
    )

    let image = CIImage(cvPixelBuffer: masked)
    let context = CIContext()
    guard let space = CGColorSpace(name: CGColorSpace.sRGB) else { exit(70) }
    try context.writePNGRepresentation(of: image, to: output, format: .RGBA8, colorSpace: space)
    print("ok \(output.path) instances=\(result.allInstances.count)")
} catch {
    FileHandle.standardError.write(Data("failed: \(error)\n".utf8))
    exit(1)
}
