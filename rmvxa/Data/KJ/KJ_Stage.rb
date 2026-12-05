# encoding: utf-8
# KJ_Stage.rb - 一张手工舞台：篮球场、北门、节目单、小卖部、西围栏、艺体馆后门
module KJ
  class Stage
    attr_reader :px, :py

    def initialize(story)
      @story = story
      @locations = story.locations
      @px = 272
      @py = 260

      @bg = Sprite.new
      @bg.bitmap = build_background
      @bg.z = 0

      @score = Sprite.new
      @score.bitmap = Bitmap.new(160, 44)
      @score.x = 194
      @score.y = 96
      @score.z = 60
      set_score("15:13", "第二节")

      @player = Sprite.new
      @player.bitmap = build_player
      @player.z = 50

      @hint = Sprite.new
      @hint.bitmap = Bitmap.new(80, 24)
      @hint.bitmap.font.name = "Microsoft YaHei"
      @hint.bitmap.font.size = 14
      @hint.bitmap.font.color = Color.new(255, 240, 180)
      @hint.bitmap.font.outline = true
      @hint.bitmap.draw_text(0, 0, 80, 24, "C 查看", 1)
      @hint.z = 55
      @hint.visible = false

      update_player
    end

    def update
      dx = 0
      dy = 0
      dx -= 3 if Input.repeat?(:LEFT)
      dx += 3 if Input.repeat?(:RIGHT)
      dy -= 3 if Input.repeat?(:UP)
      dy += 3 if Input.repeat?(:DOWN)
      if dx != 0 || dy != 0
        @px = [[@px + dx, 16].max, 528].min
        @py = [[@py + dy, 36].max, 388].min
        update_player
      end
      loc = near_location
      if loc
        @hint.visible = true
        @hint.x = [[loc["x"] + loc["w"] / 2 - 40, 0].max, 464].min
        @hint.y = [loc["y"] - 26, 4].max
      else
        @hint.visible = false
      end
    end

    def near_location
      @locations.find do |loc|
        @px >= loc["x"] - 10 && @px <= loc["x"] + loc["w"] + 10 &&
          @py >= loc["y"] - 10 && @py <= loc["y"] + loc["h"] + 10
      end
    end

    def set_score(text, sub = "第三节")
      b = @score.bitmap
      b.clear
      b.font.name = "Microsoft YaHei"
      b.font.size = 22
      b.font.bold = true
      b.font.color = Color.new(255, 90, 90)
      b.draw_text(0, 0, 160, 28, text, 1)
      b.font.size = 12
      b.font.bold = false
      b.font.color = Color.new(225, 225, 225)
      b.draw_text(0, 28, 160, 14, sub, 1)
    end

    def dispose
      [@bg, @score, @player, @hint].each { |s| s.dispose if s }
    end

    private

    def update_player
      @player.x = @px - 12
      @player.y = @py - 24
    end

    def build_player
      b = Bitmap.new(24, 32)
      b.fill_rect(6, 1, 12, 12, Color.new(238, 208, 178))
      b.fill_rect(4, 13, 16, 15, Color.new(64, 92, 156))
      b.fill_rect(4, 27, 6, 5, Color.new(30, 30, 36))
      b.fill_rect(14, 27, 6, 5, Color.new(30, 30, 36))
      b
    end

    def build_background
      b = Bitmap.new(544, 416)
      b.fill_rect(0, 0, 544, 416, Color.new(20, 24, 32))
      b.fill_rect(0, 0, 544, 132, Color.new(44, 54, 68))
      b.fill_rect(0, 132, 544, 284, Color.new(36, 60, 46))

      # 球场
      b.fill_rect(60, 150, 424, 190, Color.new(90, 60, 42))
      b.fill_rect(68, 158, 408, 174, Color.new(116, 82, 56))
      line = Color.new(232, 232, 220)
      b.fill_rect(68, 158, 408, 2, line)
      b.fill_rect(68, 330, 408, 2, line)
      b.fill_rect(68, 158, 2, 174, line)
      b.fill_rect(474, 158, 2, 174, line)
      b.fill_rect(271, 158, 2, 174, line)
      # 中圈（用四条边近似）
      b.fill_rect(252, 232, 40, 2, line)
      b.fill_rect(252, 268, 40, 2, line)
      b.fill_rect(252, 232, 2, 38, line)
      b.fill_rect(290, 232, 2, 38, line)
      # 罚球区
      b.fill_rect(96, 202, 2, 86, line)
      b.fill_rect(96, 202, 44, 2, line)
      b.fill_rect(96, 286, 44, 2, line)
      b.fill_rect(446, 202, 2, 86, line)
      b.fill_rect(404, 202, 44, 2, line)
      b.fill_rect(404, 286, 44, 2, line)
      # 篮架
      b.fill_rect(78, 204, 8, 62, Color.new(210, 210, 210))
      b.fill_rect(86, 230, 20, 4, Color.new(230, 120, 60))
      b.fill_rect(458, 204, 8, 62, Color.new(210, 210, 210))
      b.fill_rect(438, 230, 20, 4, Color.new(230, 120, 60))

      # 北门
      b.fill_rect(430, 40, 96, 76, Color.new(58, 60, 70))
      b.fill_rect(440, 50, 76, 56, Color.new(26, 30, 40))
      b.fill_rect(476, 50, 2, 56, Color.new(90, 92, 100))

      # 节目单
      b.fill_rect(24, 34, 112, 76, Color.new(120, 40, 40))
      b.fill_rect(30, 40, 100, 64, Color.new(176, 64, 58))
      b.fill_rect(38, 48, 84, 2, Color.new(240, 220, 200))
      b.fill_rect(38, 58, 60, 2, Color.new(240, 220, 200))
      b.fill_rect(38, 68, 74, 2, Color.new(240, 220, 200))
      b.fill_rect(38, 78, 50, 2, Color.new(240, 220, 200))

      # 艺体馆后门
      b.fill_rect(224, 28, 112, 70, Color.new(50, 58, 76))
      b.fill_rect(234, 38, 92, 50, Color.new(22, 26, 36))
      b.fill_rect(278, 38, 2, 50, Color.new(110, 120, 140))
      b.fill_rect(238, 42, 40, 42, Color.new(70, 90, 120))
      b.fill_rect(282, 42, 40, 42, Color.new(70, 90, 120))

      # 小卖部
      b.fill_rect(18, 330, 100, 64, Color.new(76, 62, 42))
      b.fill_rect(24, 336, 88, 52, Color.new(46, 38, 28))
      5.times do |i|
        b.fill_rect(24, 340 + i * 9, 88, 2, Color.new(110, 96, 70))
      end

      # 西围栏
      10.times do |i|
        b.fill_rect(10, 172 + i * 12, 34, 3, Color.new(130, 132, 138))
      end
      b.fill_rect(10, 168, 3, 126, Color.new(150, 152, 158))
      b.fill_rect(41, 168, 3, 126, Color.new(150, 152, 158))

      # 记分台
      b.fill_rect(214, 100, 120, 40, Color.new(30, 34, 44))
      b.fill_rect(214, 100, 120, 2, Color.new(120, 120, 130))

      b.font.name = "Microsoft YaHei"
      b.font.size = 14
      b.font.outline = true
      b.font.color = Color.new(236, 236, 236)
      b.draw_text(430, 20, 96, 20, "北门", 1)
      b.draw_text(24, 112, 112, 20, "节目单", 1)
      b.draw_text(224, 14, 112, 20, "艺体馆后门", 1)
      b.draw_text(18, 394, 100, 20, "小卖部", 1)
      b.draw_text(4, 146, 48, 20, "西围栏", 1)
      b.draw_text(214, 140, 120, 20, "记分台", 1)
      b
    end
  end
end

