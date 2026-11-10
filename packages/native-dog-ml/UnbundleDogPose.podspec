require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "UnbundleDogPose"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.homepage     = package["homepage"]
  s.license      = package["license"]
  s.authors      = package["author"]

  # VNDetectAnimalBodyPoseRequest needs iOS 17; older devices report isSupported = false.
  s.platforms    = { :ios => 15.5 }
  s.source       = { :git => "https://github.com/VinodBobby/unbundle.git", :tag => "#{s.version}" }

  s.source_files = [
    "ios/**/*.{swift}",
  ]
  s.frameworks = ["AVFoundation", "CoreMedia", "Vision"]

  load 'nitrogen/generated/ios/UnbundleDogPose+autolinking.rb'
  add_nitrogen_files(s)

  s.dependency 'VisionCamera'
  s.dependency 'React-jsi'
  s.dependency 'React-callinvoker'
  install_modules_dependencies(s)
end
