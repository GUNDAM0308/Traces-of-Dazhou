# encoding: utf-8
# KJ_Json.rb - 极简 JSON 解析器（RGSS3 / Ruby 1.9 兼容，不依赖 json 库）
module KJ
  module Json
    def self.parse(text)
      Parser.new(text).parse
    end

    class Parser
      def initialize(text)
        @s = text
        @s = @s[1..-1] if @s[0, 1] == "\uFEFF"
        @i = 0
        @n = @s.length
      end

      def parse
        skip_ws
        value = parse_value
        skip_ws
        raise "JSON: trailing data at #{@i}" if @i < @n
        value
      end

      private

      def peek
        @s[@i]
      end

      def skip_ws
        while peek == " " || peek == "\n" || peek == "\r" || peek == "\t"
          @i += 1
        end
      end

      def expect(str)
        if @s[@i, str.length] == str
          @i += str.length
        else
          raise "JSON: expected #{str.inspect} at #{@i}"
        end
      end

      def parse_value
        skip_ws
        c = peek
        if c == "{"
          parse_object
        elsif c == "["
          parse_array
        elsif c == "\""
          parse_string
        elsif c == "t"
          expect("true")
          true
        elsif c == "f"
          expect("false")
          false
        elsif c == "n"
          expect("null")
          nil
        elsif c == "-" || (c >= "0" && c <= "9")
          parse_number
        else
          raise "JSON: unexpected #{c.inspect} at #{@i}"
        end
      end

      def parse_object
        expect("{")
        obj = {}
        skip_ws
        if peek == "}"
          @i += 1
          return obj
        end
        loop do
          key = parse_string
          skip_ws
          expect(":")
          obj[key] = parse_value
          skip_ws
          c = peek
          if c == ","
            @i += 1
            skip_ws
          elsif c == "}"
            @i += 1
            break
          else
            raise "JSON: expected , or } at #{@i}"
          end
        end
        obj
      end

      def parse_array
        expect("[")
        arr = []
        skip_ws
        if peek == "]"
          @i += 1
          return arr
        end
        loop do
          arr << parse_value
          skip_ws
          c = peek
          if c == ","
            @i += 1
            skip_ws
          elsif c == "]"
            @i += 1
            break
          else
            raise "JSON: expected , or ] at #{@i}"
          end
        end
        arr
      end

      def parse_string
        expect("\"")
        out = ""
        loop do
          c = peek
          raise "JSON: unterminated string at #{@i}" if c.nil?
          @i += 1
          if c == "\""
            break
          elsif c == "\\"
            e = peek
            @i += 1
            case e
            when "\"" then out << "\""
            when "\\" then out << "\\"
            when "/"  then out << "/"
            when "b"  then out << "\b"
            when "f"  then out << "\f"
            when "n"  then out << "\n"
            when "r"  then out << "\r"
            when "t"  then out << "\t"
            when "u"
              hex = @s[@i, 4]
              @i += 4
              out << [hex.to_i(16)].pack("U")
            else
              raise "JSON: bad escape at #{@i}"
            end
          else
            out << c
          end
        end
        out
      end

      def parse_number
        start = @i
        @i += 1 if peek == "-"
        while peek && peek >= "0" && peek <= "9"
          @i += 1
        end
        if peek == "."
          @i += 1
          while peek && peek >= "0" && peek <= "9"
            @i += 1
          end
        end
        if peek == "e" || peek == "E"
          @i += 1
          @i += 1 if peek == "+" || peek == "-"
          while peek && peek >= "0" && peek <= "9"
            @i += 1
          end
        end
        num = @s[start, @i - start]
        if num.include?(".") || num.include?("e") || num.include?("E")
          num.to_f
        else
          num.to_i
        end
      end
    end
  end
end
