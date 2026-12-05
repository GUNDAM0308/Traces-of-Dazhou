# encoding: utf-8
# KJ_Story.rb - 读取 Data/story.json
module KJ
  class Story
    attr_reader :meta, :locations, :texts, :speakers

    def initialize(path)
      raw = File.open(path, "rb") { |f| f.read }
      raw.force_encoding("UTF-8") if raw.respond_to?(:force_encoding)
      @data = Json.parse(raw)
      @meta = @data["meta"] || {}
      @locations = @data["locations"] || []
      @texts = @data["texts"] || {}
      @speakers = @data["speakers"] || {}
    end

    def start_minute
      (@meta["start"] || 885).to_i
    end

    def choice_minute
      (@meta["choice"] || 892).to_i
    end

    def end_minute
      (@meta["end"] || 930).to_i
    end

    def lines(id)
      @texts[id] || []
    end

    def location(id)
      @locations.find { |loc| loc["id"] == id }
    end

    def speaker_color(name)
      entry = @speakers[name]
      return [255, 214, 128] unless entry && entry["color"]
      entry["color"]
    end
  end
end
