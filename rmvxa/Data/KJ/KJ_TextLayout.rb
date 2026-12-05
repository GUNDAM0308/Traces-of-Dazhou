# encoding: utf-8
# KJ_TextLayout.rb - 544x416 下的中文断行与禁则
module KJ
  module TextLayout
    # 这些字符不放在行首
    NO_HEAD = "，。！？、；：」』）》…—"

    # 返回 [[行, 行], ...] 的页数组；每页最多 max_lines 行
    def self.wrap(text, chars_per_line = 22, max_lines = 3)
      chars = text.each_char.to_a
      lines = []
      line = ""
      chars.each do |ch|
        if ch == "\n"
          lines << line unless line.empty?
          line = ""
          next
        end
        if line.length >= chars_per_line
          if NO_HEAD.include?(ch) && line.length > 1
            last = line[-1, 1]
            line = line[0, line.length - 1]
            lines << line
            line = last + ch
          else
            lines << line
            line = ch
          end
        else
          line << ch
        end
      end
      lines << line unless line.empty?
      pages = []
      lines.each_slice(max_lines) { |slice| pages << slice }
      pages
    end
  end
end
