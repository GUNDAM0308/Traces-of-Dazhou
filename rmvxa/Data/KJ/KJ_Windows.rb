# encoding: utf-8
# KJ_Windows.rb - 时钟、消息、选择、记录 cut-in、尾声窗口
module KJ
  class Window_KJClock < Window_Base
    def initialize(clock, record)
      super(368, 8, 168, 80)
      @clock = clock
      @record = record
      @last_minute = -1
      @last_count = -1
      self.opacity = 225
      self.back_opacity = 225
      refresh
    end

    def update
      super
      if @last_minute != @clock.minute || @last_count != @record.count_negative
        refresh
      end
    end

    def refresh
      @last_minute = @clock.minute
      @last_count = @record.count_negative
      contents.clear
      contents.font.name = "Microsoft YaHei"
      contents.font.outline = true
      contents.font.size = 24
      contents.font.color = Color.new(255, 255, 255)
      draw_text(0, 0, 144, 30, @clock.hhmm, 1)

      total = 90.0
      elapsed = (@clock.minute - 840).to_f
      rate = elapsed / total
      rate = 0.0 if rate < 0
      rate = 1.0 if rate > 1
      color = if @clock.minute >= 890
        Color.new(220, 70, 60)
      elsif @clock.minute >= 885
        Color.new(230, 170, 60)
      else
        Color.new(90, 190, 140)
      end
      contents.fill_rect(6, 34, 132, 4, Color.new(35, 38, 46))
      contents.fill_rect(6, 34, (132 * rate).to_i, 4, color)
      contents.font.size = 12
      contents.font.color = Color.new(210, 214, 222)
      draw_text(0, 40, 144, 16, "记录 #{@record.count_negative}", 2)
    end
  end

  class Window_KJMessage < Window_Base
    def initialize
      super(0, 288, 544, 120)
      @line = nil
      @pages = []
      @page = 0
      self.opacity = 230
      self.back_opacity = 230
      hide
    end

    def set_line(line)
      @line = line
      max_lines = line["ch"] == "dialogue" ? 2 : 3
      @pages = TextLayout.wrap(line["t"] || "", 22, max_lines)
      @page = 0
      refresh
      show
    end

    def next_page
      if @page < @pages.size - 1
        @page += 1
        refresh
        true
      else
        false
      end
    end

    def refresh
      contents.clear
      return if @line.nil?
      contents.font.name = "Microsoft YaHei"
      contents.font.outline = true
      y = 6
      if @line["ch"] == "dialogue" && @line["who"]
        contents.fill_rect(0, 0, 136, 28, Color.new(28, 32, 44, 225))
        contents.font.size = 20
        contents.font.color = Color.new(255, 220, 140)
        draw_text(8, 0, 124, 28, @line["who"])
        y = 34
        contents.font.color = Color.new(245, 245, 245)
      elsif @line["ch"] == "inner"
        contents.fill_rect(0, 0, contents.width, contents.height, Color.new(48, 52, 60, 205))
        contents.font.color = Color.new(200, 208, 220)
      else
        contents.font.color = Color.new(245, 245, 245)
      end
      contents.font.size = 22
      page = @pages[@page] || []
      page.each_with_index do |text, i|
        draw_text(8, y + i * 28, contents.width - 16, 28, text)
      end
    end
  end

  class Window_KJChoice < Window_Command
    def initialize
      super(72, 196)
      self.opacity = 240
      self.back_opacity = 240
      contents.font.size = 22
      refresh
      select(0)
    end

    def window_width
      400
    end

    def window_height
      180
    end

    def make_command_list
      add_command("把球传出去", :stay)
      add_command("把球扔下，走向艺体馆", :go)
      add_command("说去上厕所，两边跑", :both)
    end

    def item_height
      34
    end
  end

  class Window_KJConfirm < Window_Command
    def initialize
      super(122, 220)
      self.opacity = 245
      self.back_opacity = 245
      contents.font.size = 22
      refresh
      select(1)
    end

    def window_width
      300
    end

    def window_height
      120
    end

    def make_command_list
      add_command("走", :go)
      add_command("再想想", :think)
    end

    def item_height
      34
    end
  end

  class Window_KJPrompt < Window_Base
    def initialize(text)
      super(72, 150, 400, 64)
      self.opacity = 240
      self.back_opacity = 240
      contents.font.name = "Microsoft YaHei"
      contents.font.size = 20
      contents.font.color = Color.new(245, 245, 245)
      contents.font.outline = true
      pages = TextLayout.wrap(text, 18, 2)
      pages[0].each_with_index do |line, i|
        draw_text(8, 4 + i * 26, contents.width - 16, 26, line)
      end
    end
  end

  class Window_KJRecord < Window_Base
    def initialize(entry)
      super(72, 96, 400, 224)
      @entry = entry
      self.opacity = 248
      self.back_opacity = 248
      refresh
    end

    def refresh
      contents.clear
      contents.font.name = "Microsoft YaHei"
      contents.font.outline = true
      contents.font.size = 18
      contents.font.color = Color.new(240, 240, 240)
      draw_text(0, 0, 368, 26, "俊采节情况记录表", 1)
      contents.fill_rect(0, 30, 368, 2, Color.new(170, 170, 170))

      rows = [
        ["时间", @entry["time"]],
        ["地点", @entry["place"]],
        ["姓名", "我"],
        ["记录人", @entry["who"]]
      ]
      y = 40
      rows.each do |label, value|
        contents.font.size = 16
        contents.font.color = Color.new(170, 176, 186)
        draw_text(8, y, 70, 24, label)
        contents.font.color = Color.new(240, 240, 240)
        draw_text(78, y, 280, 24, value.to_s)
        y += 26
      end

      contents.font.size = 16
      contents.font.color = Color.new(170, 176, 186)
      draw_text(8, 146, 70, 24, "事由")
      contents.font.size = 28
      contents.font.color = Color.new(255, 210, 120)
      draw_text(78, 138, 240, 36, @entry["kind"].to_s)

      contents.font.size = 15
      contents.font.color = Color.new(220, 90, 80)
      draw_text(190, 174, 170, 22, "俊采节·情况记录", 2)
    end
  end

  class Window_KJEnding < Window_Base
    def initialize(lines)
      super(0, 0, 544, 416)
      @lines = lines
      self.opacity = 255
      self.back_opacity = 255
      refresh
    end

    def refresh
      contents.fill_rect(0, 0, contents.width, contents.height, Color.new(0, 0, 0))
      contents.font.name = "Microsoft YaHei"
      contents.font.outline = false
      contents.font.size = 20
      y = 8
      @lines.each do |line|
        text = line.is_a?(Hash) ? (line["t"] || "").to_s : line.to_s
        ch = line.is_a?(Hash) ? line["ch"] : "narration"
        contents.font.color = ch == "inner" ? Color.new(190, 198, 210) : Color.new(238, 238, 238)
        TextLayout.wrap(text, 24, 1).each do |page|
          draw_text(16, y, contents.width - 32, 26, page[0])
          y += 26
        end
      end
      contents.font.size = 15
      contents.font.color = Color.new(150, 150, 150)
      draw_text(16, 360, contents.width - 32, 24, "按 C 返回标题", 1)
    end
  end
end
